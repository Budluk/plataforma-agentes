CREATE FUNCTION public.commercial_role(p_org uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT m.role FROM public.memberships m JOIN public.organizations o ON o.id=m.organization_id WHERE m.organization_id=p_org AND m.user_id=auth.uid() AND m.active AND o.active
$$;
REVOKE ALL ON FUNCTION public.commercial_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commercial_role(uuid) TO authenticated, service_role;
CREATE FUNCTION public.commercial_has_role(p_org uuid,p_roles text[]) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT coalesce(public.commercial_role(p_org)=ANY(p_roles),false) $$;
REVOKE ALL ON FUNCTION public.commercial_has_role(uuid,text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commercial_has_role(uuid,text[]) TO authenticated, service_role;
CREATE FUNCTION public.commercial_kill_open() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT coalesce((SELECT NOT engaged FROM public.kill_switch WHERE id=1),false) $$;
REVOKE ALL ON FUNCTION public.commercial_kill_open() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commercial_kill_open() TO authenticated, service_role;
CREATE FUNCTION public.commercial_require_write(p_org uuid,p_roles text[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE halted boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT public.commercial_has_role(p_org,p_roles) THEN RAISE EXCEPTION 'membership_required' USING ERRCODE='42501'; END IF;
 SELECT engaged INTO halted FROM public.kill_switch WHERE id=1 FOR SHARE;
 IF halted IS DISTINCT FROM false THEN RAISE EXCEPTION 'kill_switch_active_or_unreadable' USING ERRCODE='42501'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.commercial_require_write(uuid,text[]) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.commercial_agent_allowed(p_org uuid,p_agent text,p_action text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.commercial_role(p_org) IS NOT NULL AND EXISTS(SELECT 1 FROM public.agent_grants g WHERE g.organization_id=p_org AND g.agent_id=p_agent AND g.active AND p_action=ANY(g.actions) AND (p_action IN ('pipeline.read','insights.read') OR g.autonomy='autonomo_controlado'))
$$;
REVOKE ALL ON FUNCTION public.commercial_agent_allowed(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commercial_agent_allowed(uuid,text,text) TO authenticated, service_role;
CREATE FUNCTION public.commercial_integration_allowed(p_org uuid,p_integration text,p_scope text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.commercial_role(p_org) IS NOT NULL AND EXISTS(SELECT 1 FROM public.integration_grants g WHERE g.organization_id=p_org AND g.integration=p_integration AND g.active AND p_scope=ANY(g.scopes) AND (g.expires_at IS NULL OR g.expires_at>now()))
$$;
REVOKE ALL ON FUNCTION public.commercial_integration_allowed(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commercial_integration_allowed(uuid,text,text) TO authenticated, service_role;

CREATE FUNCTION public.commercial_event(p_org uuid,p_action text,p_type text,p_entity uuid,p_result text DEFAULT 'ok') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE run uuid:=gen_random_uuid(); prev text; h text; ts numeric:=extract(epoch FROM clock_timestamp()); summary text:='commercial.'||p_action;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'identity_required' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_org::text,0));
 SELECT hash INTO prev FROM public.commercial_audit_events WHERE organization_id=p_org ORDER BY ts_exact DESC,id DESC LIMIT 1;
 prev:=coalesce(prev,repeat('0',64));
 h:=encode(sha256(convert_to(prev||jsonb_build_object('run_id',run,'organization_id',p_org,'actor',auth.uid(),'action',p_action,'entity_type',p_type,'entity_id',p_entity,'summary',summary,'ts_exact',ts,'result',p_result)::text,'UTF8')),'hex');
 INSERT INTO public.commercial_audit_events(organization_id,run_id,actor,action,entity_type,entity_id,summary,ts_exact,result,prev_hash,hash) VALUES(p_org,run,auth.uid(),p_action,p_type,p_entity,summary,ts,p_result,prev,h);
 INSERT INTO public.activity_log(organization_id,run_id,actor,action,entity_type,entity_id,summary,ts_exact,result) VALUES(p_org,run,auth.uid(),p_action,p_type,p_entity,summary,ts,p_result);
 RETURN run;
END $$;
REVOKE ALL ON FUNCTION public.commercial_event(uuid,text,text,uuid,text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.commercial_approval_hash(p_action text,p_type text,p_entity uuid,p_params jsonb DEFAULT '{}') RETURNS text LANGUAGE sql IMMUTABLE SET search_path='' AS $$ SELECT encode(sha256(convert_to(jsonb_build_object('action',p_action,'entity_type',p_type,'entity_id',p_entity,'params',p_params)::text,'UTF8')),'hex') $$;
REVOKE ALL ON FUNCTION public.commercial_approval_hash(text,text,uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_approval_hash(text,text,uuid,jsonb) TO authenticated,service_role;

CREATE FUNCTION public.commercial_consume_approval(p_org uuid,p_action text,p_type text,p_entity uuid,p_params jsonb DEFAULT '{}') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid;
BEGIN
 SELECT id INTO a FROM public.commercial_approvals WHERE organization_id=p_org AND action=p_action AND entity_type=p_type AND entity_id=p_entity AND params_hash=public.commercial_approval_hash(p_action,p_type,p_entity,p_params) AND status='approved' AND expires_at>clock_timestamp() ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
 IF a IS NULL THEN RAISE EXCEPTION 'human_approval_required' USING ERRCODE='42501'; END IF;
 UPDATE public.commercial_approvals SET status='used',used_at=clock_timestamp() WHERE id=a;
 INSERT INTO public.approval_events(organization_id,approval_id,event) VALUES(p_org,a,'used');
 RETURN a;
END $$;
REVOKE ALL ON FUNCTION public.commercial_consume_approval(uuid,text,text,uuid,jsonb) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.commercial_entity_exists(p_org uuid,p_type text,p_entity uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE found_row boolean;
BEGIN
 IF p_type<>ALL(ARRAY['organizations','people','companies','contacts','addresses','tags','notes','attachments','activities','lead_sources','leads','opportunities','products','price_tables','price_items','proposals','proposal_items','orders','order_items','conversations','messages','message_templates','workflows','workflow_runs','workflow_steps','data_subject_requests','retention_policies','forecasts','memberships','agent_grants','integration_grants','pipeline_stages','entity_tags']) THEN RETURN false; END IF;
 EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I WHERE organization_id=$1 AND id=$2)',p_type) INTO found_row USING p_org,p_entity;
 RETURN found_row;
END $$;
REVOKE ALL ON FUNCTION public.commercial_entity_exists(uuid,text,uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.commercial_request_approval(p_org uuid,p_action text,p_entity_type text,p_entity_id uuid,p_params jsonb DEFAULT '{}') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid; allowed text[];
BEGIN
 allowed:=CASE WHEN p_action='permissions' THEN ARRAY['owner'] WHEN p_action IN ('export','delete') THEN ARRAY['owner','admin'] ELSE ARRAY['owner','admin','manager','seller'] END;
 PERFORM public.commercial_require_write(p_org,allowed);
 IF NOT public.commercial_entity_exists(p_org,p_entity_type,p_entity_id) THEN RAISE EXCEPTION 'entity_not_in_organization' USING ERRCODE='42501'; END IF;
 IF p_action IN ('export','delete') AND p_params<>'{}'::jsonb THEN RAISE EXCEPTION 'invalid_approval_parameters'; END IF;
 IF octet_length(p_params::text)>4096 THEN RAISE EXCEPTION 'approval_parameters_too_large'; END IF;
 INSERT INTO public.commercial_approvals(organization_id,action,entity_type,entity_id,params_hash,expires_at) VALUES(p_org,p_action,p_entity_type,p_entity_id,public.commercial_approval_hash(p_action,p_entity_type,p_entity_id,p_params),clock_timestamp()+interval '1 hour') RETURNING id INTO a;
 INSERT INTO public.approval_events(organization_id,approval_id,event) VALUES(p_org,a,'requested');
 RETURN a;
END $$;
REVOKE ALL ON FUNCTION public.commercial_request_approval(uuid,text,text,uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_request_approval(uuid,text,text,uuid,jsonb) TO authenticated;

CREATE FUNCTION public.commercial_decide_approval(p_org uuid,p_id uuid,p_approve boolean,p_confirm text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.commercial_approvals; decision text;
BEGIN
 IF p_confirm<>'SIM' THEN RAISE EXCEPTION 'confirmation_SIM_required'; END IF;
 SELECT * INTO a FROM public.commercial_approvals WHERE organization_id=p_org AND id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'approval_not_found'; END IF;
 PERFORM public.commercial_require_write(p_org,CASE WHEN a.action='permissions' THEN ARRAY['owner'] WHEN a.action IN ('export','delete') THEN ARRAY['owner','admin'] ELSE ARRAY['owner','admin','manager'] END);
 IF a.status<>'pending' OR a.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'approval_used_or_expired'; END IF;
 decision:=CASE WHEN p_approve THEN 'approved' ELSE 'denied' END;
 UPDATE public.commercial_approvals SET status=decision,decided_by=auth.uid(),decided_at=clock_timestamp() WHERE id=a.id;
 INSERT INTO public.approval_events(organization_id,approval_id,event) VALUES(p_org,a.id,decision);
 RETURN decision;
END $$;
REVOKE ALL ON FUNCTION public.commercial_decide_approval(uuid,uuid,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_decide_approval(uuid,uuid,boolean,text) TO authenticated;

CREATE FUNCTION public.commercial_authorize_export(p_org uuid,p_confirm text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_confirm<>'SIM' THEN RAISE EXCEPTION 'confirmation_SIM_required'; END IF;
 PERFORM public.commercial_require_write(p_org,ARRAY['owner','admin']);
 PERFORM public.commercial_consume_approval(p_org,'export','organizations',p_org);
 RETURN public.commercial_event(p_org,'export.authorized','organizations',p_org);
END $$;
REVOKE ALL ON FUNCTION public.commercial_authorize_export(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_authorize_export(uuid,text) TO authenticated;

CREATE FUNCTION public.commercial_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN RAISE EXCEPTION 'commercial_append_only' USING ERRCODE='42501'; END $$;
REVOKE ALL ON FUNCTION public.commercial_immutable() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.commercial_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE row_data jsonb; old_data jsonb; halted boolean; org uuid; owner_id uuid; permission_params jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'identity_required' USING ERRCODE='42501'; END IF;
 SELECT engaged INTO halted FROM public.kill_switch WHERE id=1 FOR SHARE;
 IF halted IS DISTINCT FROM false THEN RAISE EXCEPTION 'kill_switch_active_or_unreadable' USING ERRCODE='42501'; END IF;
 row_data:=CASE WHEN TG_OP='DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
 org:=(row_data->>'organization_id')::uuid;
 IF TG_OP='UPDATE' THEN
  old_data:=to_jsonb(OLD);
  IF row_data->>'organization_id' IS DISTINCT FROM old_data->>'organization_id' OR row_data->>'id' IS DISTINCT FROM old_data->>'id' OR row_data->>'created_by' IS DISTINCT FROM old_data->>'created_by' OR row_data->>'created_at' IS DISTINCT FROM old_data->>'created_at' THEN RAISE EXCEPTION 'immutable_identity' USING ERRCODE='42501'; END IF;
  NEW:=jsonb_populate_record(NEW,jsonb_build_object('updated_at',clock_timestamp()));
 ELSIF TG_OP='INSERT' THEN
  NEW:=jsonb_populate_record(NEW,jsonb_build_object('created_by',auth.uid(),'created_at',clock_timestamp(),'updated_at',clock_timestamp()));
 END IF;
 IF row_data ? 'owner_user_id' THEN
  owner_id:=(row_data->>'owner_user_id')::uuid;
  IF NOT EXISTS(SELECT 1 FROM public.memberships WHERE organization_id=org AND user_id=owner_id AND active) THEN RAISE EXCEPTION 'owner_not_in_organization' USING ERRCODE='42501'; END IF;
  IF public.commercial_role(org)='seller' AND owner_id<>auth.uid() THEN RAISE EXCEPTION 'seller_own_records_only' USING ERRCODE='42501'; END IF;
 END IF;
 IF TG_TABLE_NAME='memberships' THEN
  IF TG_OP<>'INSERT' AND OLD.role='owner' AND OLD.active AND (TG_OP='DELETE' OR NEW.role<>'owner' OR NOT NEW.active) THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(org::text,1));
   IF NOT EXISTS(SELECT 1 FROM public.memberships WHERE organization_id=org AND role='owner' AND active AND id<>OLD.id) THEN RAISE EXCEPTION 'last_owner_required'; END IF;
  END IF;
  IF TG_OP='INSERT' AND row_data->>'role'='owner' AND row_data->>'user_id'=auth.uid()::text AND NOT EXISTS(SELECT 1 FROM public.memberships WHERE organization_id=org) AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org AND created_by=auth.uid()) THEN RETURN NEW; END IF;
  IF TG_OP<>'DELETE' AND (TG_OP='INSERT' OR row_data->>'role' IS DISTINCT FROM old_data->>'role' OR row_data->>'user_id' IS DISTINCT FROM old_data->>'user_id') THEN
   PERFORM public.commercial_require_write(org,ARRAY['owner']);
   permission_params:=jsonb_build_object('table','memberships','user_id',row_data->>'user_id','role',row_data->>'role','active',(row_data->>'active')::boolean);
   PERFORM public.commercial_consume_approval(org,'permissions','organizations',org,permission_params);
  END IF;
 ELSIF TG_TABLE_NAME='agent_grants' AND TG_OP<>'DELETE' THEN
  PERFORM public.commercial_require_write(org,ARRAY['owner']);
  IF EXISTS(SELECT 1 FROM jsonb_array_elements_text(row_data->'actions') a WHERE a.value<>ALL(ARRAY['pipeline.read','insights.read','lead.draft','task.draft','proposal.draft','opportunity.move','discount.apply'])) THEN RAISE EXCEPTION 'agent_action_not_allowlisted'; END IF;
  permission_params:=jsonb_build_object('table','agent_grants','agent_id',row_data->>'agent_id','actions',row_data->'actions','autonomy',row_data->>'autonomy','active',(row_data->>'active')::boolean);
  PERFORM public.commercial_consume_approval(org,'permissions','organizations',org,permission_params);
 ELSIF TG_TABLE_NAME='integration_grants' AND TG_OP<>'DELETE' THEN
  PERFORM public.commercial_require_write(org,ARRAY['owner']);
  IF EXISTS(SELECT 1 FROM jsonb_array_elements_text(row_data->'scopes') s WHERE s.value<>ALL(ARRAY['read','draft','analyze'])) THEN RAISE EXCEPTION 'integration_scope_not_allowlisted'; END IF;
  permission_params:=jsonb_build_object('table','integration_grants','integration',row_data->>'integration','scopes',row_data->'scopes','active',(row_data->>'active')::boolean,'expires_at',row_data->'expires_at');
  PERFORM public.commercial_consume_approval(org,'permissions','organizations',org,permission_params);
 END IF;
 IF TG_TABLE_NAME IN ('people','companies') AND TG_OP<>'DELETE' AND ((TG_OP='INSERT' AND row_data->>'document_token' IS NOT NULL) OR (TG_OP='UPDATE' AND (row_data->>'document_token' IS DISTINCT FROM old_data->>'document_token' OR row_data->>'document_last4' IS DISTINCT FROM old_data->>'document_last4'))) THEN RAISE EXCEPTION 'document_HMAC_not_provisioned' USING ERRCODE='42501'; END IF;
 IF TG_TABLE_NAME='attachments' AND TG_OP<>'DELETE' AND (split_part(row_data->>'storage_path','/',1)<>org::text OR row_data->>'uploaded_by'<>auth.uid()::text OR row_data->>'storage_path' LIKE '%..%') THEN RAISE EXCEPTION 'attachment_path_or_uploader_invalid'; END IF;
 IF TG_OP='DELETE' THEN
  PERFORM public.commercial_consume_approval(org,'delete',TG_TABLE_NAME,(row_data->>'id')::uuid);
  RETURN OLD;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.commercial_guard() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.commercial_record() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb;
BEGIN
 r:=CASE WHEN TG_OP='DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
 PERFORM public.commercial_event((r->>'organization_id')::uuid,lower(TG_OP),TG_TABLE_NAME,(r->>'id')::uuid);
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.commercial_record() FROM PUBLIC,anon,authenticated;

DO $policies$
DECLARE t record; roles text[]; delete_roles text[]; own boolean; immutable boolean;
BEGIN
FOR t IN SELECT table_name FROM information_schema.columns WHERE table_schema='public' AND column_name='organization_id'
LOOP
 immutable:=t.table_name=ANY(ARRAY['activity_log','commercial_audit_events','consent_events','approval_events','opportunity_moves','proposal_versions','lead_scores']);
 roles:=CASE WHEN t.table_name IN ('organizations','memberships','agent_grants','integration_grants','products','price_tables','price_items','pipeline_stages','lead_sources','workflows','workflow_runs','workflow_steps','data_subject_requests','retention_policies','forecasts') THEN ARRAY['owner','admin'] ELSE ARRAY['owner','admin','manager','seller'] END;
 delete_roles:=CASE WHEN t.table_name IN ('organizations','memberships','agent_grants','integration_grants','products','price_tables','price_items','workflows','workflow_runs','workflow_steps','data_subject_requests','retention_policies','forecasts','pipeline_stages','lead_sources') THEN ARRAY['owner'] ELSE ARRAY['owner','admin'] END;
 own:=t.table_name=ANY(ARRAY['people','companies','contacts','addresses','notes','attachments','leads','opportunities','proposals','proposal_items','orders','order_items','conversations','messages']);
 IF t.table_name IN ('agent_grants','integration_grants','commercial_audit_events','activity_log','consent_events') THEN
  EXECUTE format('CREATE POLICY tenant_read ON public.%I FOR SELECT TO authenticated USING (public.commercial_has_role(organization_id,ARRAY[''owner'',''admin'']))',t.table_name);
 ELSIF t.table_name IN ('commercial_approvals','approval_events') THEN
  EXECUTE format('CREATE POLICY tenant_read ON public.%I FOR SELECT TO authenticated USING (public.commercial_has_role(organization_id,ARRAY[''owner'',''admin'',''manager'',''seller'']))',t.table_name);
 ELSE
  EXECUTE format('CREATE POLICY tenant_read ON public.%I FOR SELECT TO authenticated USING (public.commercial_role(organization_id) IS NOT NULL)',t.table_name);
 END IF;
 IF NOT immutable AND t.table_name<>'commercial_approvals' THEN
  IF t.table_name<>'organizations' THEN
   EXECUTE format('CREATE POLICY tenant_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (public.commercial_kill_open() AND public.commercial_has_role(organization_id,%L::text[]) %s)',t.table_name,roles,CASE WHEN own THEN 'AND (public.commercial_role(organization_id)<>''seller'' OR owner_user_id=auth.uid())' ELSE '' END);
  END IF;
  EXECUTE format('CREATE POLICY tenant_update ON public.%I FOR UPDATE TO authenticated USING (public.commercial_kill_open() AND public.commercial_has_role(organization_id,%L::text[]) %s) WITH CHECK (public.commercial_kill_open() AND public.commercial_has_role(organization_id,%L::text[]) %s)',t.table_name,roles,CASE WHEN own THEN 'AND (public.commercial_role(organization_id)<>''seller'' OR owner_user_id=auth.uid())' ELSE '' END,roles,CASE WHEN own THEN 'AND (public.commercial_role(organization_id)<>''seller'' OR owner_user_id=auth.uid())' ELSE '' END);
  EXECUTE format('CREATE POLICY tenant_delete ON public.%I FOR DELETE TO authenticated USING (public.commercial_kill_open() AND public.commercial_has_role(organization_id,%L::text[]))',t.table_name,delete_roles);
 END IF;
 IF immutable THEN
  EXECUTE format('CREATE TRIGGER immutable_events BEFORE UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.commercial_immutable()',t.table_name);
 ELSE
  EXECUTE format('CREATE TRIGGER commercial_before BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.commercial_guard()',t.table_name);
 END IF;
 IF t.table_name NOT IN ('activity_log','commercial_audit_events') THEN
  EXECUTE format('CREATE TRIGGER commercial_after AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.commercial_record()',t.table_name);
 END IF;
END LOOP;
END $policies$;

CREATE FUNCTION public.commercial_create_organization(p_name text,p_slug text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE org uuid; halted boolean;
BEGIN
 PERFORM public.require_operator();
 SELECT engaged INTO halted FROM public.kill_switch WHERE id=1 FOR SHARE;
 IF halted IS DISTINCT FROM false THEN RAISE EXCEPTION 'kill_switch_active_or_unreadable'; END IF;
 IF length(trim(p_name)) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'invalid_organization_name'; END IF;
 INSERT INTO public.organizations(name,slug) VALUES(trim(p_name),p_slug) RETURNING id INTO org;
 INSERT INTO public.memberships(organization_id,user_id,role) VALUES(org,auth.uid(),'owner');
 INSERT INTO public.pipeline_stages(organization_id,key,label,position)
 SELECT org,key,label,ord FROM (VALUES ('lead_recebido','Lead recebido',1),('lead_identificado','Lead identificado',2),('primeiro_contato','Primeiro contato',3),('qualificacao','Qualificação',4),('reuniao_demo','Reunião / demonstração',5),('proposta_enviada','Proposta enviada',6),('negociacao','Negociação',7),('fechamento','Fechamento',8),('venda_ganha','Venda ganha',9),('venda_perdida','Venda perdida',10),('pos_venda','Pós-venda',11)) AS stages(key,label,ord);
 RETURN org;
END $$;
REVOKE ALL ON FUNCTION public.commercial_create_organization(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_create_organization(text,text) TO authenticated;

CREATE FUNCTION public.commercial_storage_access(p_path text,p_write boolean DEFAULT false,p_owner text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE org uuid;
BEGIN
 IF p_path LIKE '%..%' OR split_part(p_path,'/',1)!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN RETURN false; END IF;
 org:=split_part(p_path,'/',1)::uuid;
 IF p_write THEN RETURN public.commercial_kill_open() AND public.commercial_has_role(org,ARRAY['owner','admin','manager','seller']) AND (p_owner=auth.uid()::text); END IF;
 RETURN public.commercial_role(org) IS NOT NULL;
END $$;
REVOKE ALL ON FUNCTION public.commercial_storage_access(text,boolean,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_storage_access(text,boolean,text) TO authenticated;
CREATE POLICY commercial_attachment_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='commercial-attachments' AND public.commercial_storage_access(name));
CREATE POLICY commercial_attachment_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='commercial-attachments' AND public.commercial_storage_access(name,true,owner_id));
COMMENT ON FUNCTION public.commercial_authorize_export(uuid,text) IS 'Consumes a tenant human approval and records a redacted authorization only; Phase 2 does not expose data exports or any sending/payment/execution tool.';