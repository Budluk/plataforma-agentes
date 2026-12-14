CREATE OR REPLACE FUNCTION public.commercial_relation_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb:=to_jsonb(NEW); org uuid:=NEW.organization_id; target_type text; target_id uuid; actual_owner uuid;
BEGIN
 IF TG_TABLE_NAME IN ('notes','attachments','activities','entity_tags') THEN
  target_type:=r->>'entity_type'; target_id:=(r->>'entity_id')::uuid;
 ELSIF TG_TABLE_NAME='proposals' THEN
  target_type:=CASE WHEN r->>'customer_kind'='person' THEN 'people' ELSE 'companies' END; target_id:=(r->>'customer_id')::uuid;
 ELSIF TG_TABLE_NAME='data_subject_requests' THEN
  target_type:=CASE WHEN r->>'subject_kind'='person' THEN 'people' ELSE 'companies' END; target_id:=(r->>'data_subject_ref')::uuid;
 END IF;
 IF target_type IS NOT NULL THEN
  IF NOT public.commercial_entity_exists(org,target_type,target_id) THEN RAISE EXCEPTION 'entity_not_in_organization' USING ERRCODE='42501'; END IF;
  IF public.commercial_role(org)='seller' AND target_type IN ('people','companies','contacts','addresses','notes','attachments','activities','leads','opportunities','proposals','orders','conversations') THEN
   EXECUTE format('SELECT owner_user_id FROM public.%I WHERE organization_id=$1 AND id=$2',target_type) INTO actual_owner USING org,target_id;
   IF actual_owner IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'seller_own_records_only' USING ERRCODE='42501'; END IF;
  END IF;
 END IF;
 IF TG_TABLE_NAME IN ('contacts','addresses','leads','opportunities') AND public.commercial_role(org)='seller' THEN
  IF r->>'person_id' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.people WHERE organization_id=org AND id=(r->>'person_id')::uuid AND owner_user_id=auth.uid()) THEN RAISE EXCEPTION 'seller_own_records_only' USING ERRCODE='42501'; END IF;
  IF r->>'company_id' IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.companies WHERE organization_id=org AND id=(r->>'company_id')::uuid AND owner_user_id=auth.uid()) THEN RAISE EXCEPTION 'seller_own_records_only' USING ERRCODE='42501'; END IF;
 END IF;
 IF TG_TABLE_NAME='leads' THEN
  IF NOT EXISTS(SELECT 1 FROM public.lead_sources WHERE organization_id=org AND id=(r->>'source_id')::uuid AND authorized AND nullif(trim(legal_basis),'') IS NOT NULL) THEN RAISE EXCEPTION 'authorized_lead_source_required'; END IF;
 ELSIF TG_TABLE_NAME='notes' THEN
  IF (r->>'author')::uuid<>auth.uid() THEN RAISE EXCEPTION 'author_mismatch'; END IF;
 ELSIF TG_TABLE_NAME='conversations' THEN
  IF NOT EXISTS(SELECT 1 FROM public.memberships WHERE organization_id=org AND user_id=(r->>'assignee_user_id')::uuid AND active) THEN RAISE EXCEPTION 'assignee_not_in_organization'; END IF;
 ELSIF TG_TABLE_NAME='messages' THEN
  IF r->>'approved_by' IS NOT NULL THEN RAISE EXCEPTION 'message_approval_not_available_in_phase2'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.conversations WHERE organization_id=org AND id=(r->>'conversation_id')::uuid AND (public.commercial_role(org)<>'seller' OR owner_user_id=auth.uid())) THEN RAISE EXCEPTION 'conversation_not_owned'; END IF;
 ELSIF TG_TABLE_NAME='workflow_runs' THEN
  IF (r->>'max_attempts')::integer>(SELECT max_attempts FROM public.workflows WHERE organization_id=org AND id=(r->>'workflow_id')::uuid) THEN RAISE EXCEPTION 'workflow_attempt_limit'; END IF;
 ELSIF TG_TABLE_NAME='workflow_steps' THEN
  IF (r->>'max_attempts')::integer>(SELECT max_attempts FROM public.workflow_runs WHERE organization_id=org AND id=(r->>'run_id')::uuid) THEN RAISE EXCEPTION 'workflow_attempt_limit'; END IF;
  IF (r->>'actor')::uuid<>auth.uid() OR r->'detail'<>'{}'::jsonb THEN RAISE EXCEPTION 'workflow_detail_requires_redacted_contract'; END IF;
 ELSIF TG_TABLE_NAME='workflows' THEN
  IF (r->>'active')::boolean OR r->'steps'<>'[]'::jsonb OR r->'conditions'<>'{}'::jsonb THEN RAISE EXCEPTION 'workflow_execution_not_available_in_phase2'; END IF;
 ELSIF TG_TABLE_NAME='orders' THEN
  IF r->>'status'<>'draft' OR r->>'paid_at' IS NOT NULL THEN RAISE EXCEPTION 'payment_execution_forbidden'; END IF;
 ELSIF TG_TABLE_NAME='forecasts' THEN
  IF nullif(trim(r->>'limitations'),'') IS NULL THEN RAISE EXCEPTION 'forecast_limitations_required'; END IF;
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.commercial_decide_approval(p_org uuid,p_id uuid,p_approve boolean,p_confirm text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.commercial_approvals; decision text;
BEGIN
 IF p_confirm IS DISTINCT FROM 'SIM' OR p_approve IS NULL THEN RAISE EXCEPTION 'confirmation_SIM_required'; END IF;
 PERFORM public.commercial_require_write(p_org,ARRAY['owner','admin','manager']);
 SELECT * INTO a FROM public.commercial_approvals WHERE organization_id=p_org AND id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'approval_not_found'; END IF;
 IF a.action='permissions' AND NOT public.commercial_has_role(p_org,ARRAY['owner']) THEN RAISE EXCEPTION 'owner_required' USING ERRCODE='42501'; END IF;
 IF a.action IN ('export','delete') AND NOT public.commercial_has_role(p_org,ARRAY['owner','admin']) THEN RAISE EXCEPTION 'admin_required' USING ERRCODE='42501'; END IF;
 IF a.status<>'pending' OR a.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'approval_used_or_expired'; END IF;
 decision:=CASE WHEN p_approve THEN 'approved' ELSE 'denied' END;
 UPDATE public.commercial_approvals SET status=decision,decided_by=auth.uid(),decided_at=clock_timestamp() WHERE id=a.id;
 INSERT INTO public.approval_events(organization_id,approval_id,event) VALUES(p_org,a.id,decision);
 RETURN decision;
END $$;
CREATE OR REPLACE FUNCTION public.commercial_authorize_export(p_org uuid,p_confirm text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_confirm IS DISTINCT FROM 'SIM' THEN RAISE EXCEPTION 'confirmation_SIM_required'; END IF;
 PERFORM public.commercial_require_write(p_org,ARRAY['owner','admin']);
 PERFORM public.commercial_consume_approval(p_org,'export','organizations',p_org);
 RETURN public.commercial_event(p_org,'export.authorized','organizations',p_org);
END $$;
COMMENT ON FUNCTION public.commercial_agent_pipeline(uuid,text) IS 'Grant-checked tenant aggregate only; no agent execution or mutation. Application orchestration must use requireOperator plus tenant resolution in Phase A3–A6.';