ALTER TABLE public.organizations ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE public.price_tables ADD COLUMN payment_terms text NOT NULL DEFAULT '';
ALTER TABLE public.price_items ADD COLUMN tax_pct numeric(5,2) NOT NULL DEFAULT 0 CHECK(tax_pct BETWEEN 0 AND 100);

CREATE OR REPLACE FUNCTION public.commercial_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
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
  IF TG_OP<>'INSERT' AND OLD.role='owner' AND OLD.active AND (TG_OP='DELETE' OR NEW.role<>'owner' OR NOT NEW.active OR NEW.user_id<>OLD.user_id) THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(org::text,1));
   IF NOT EXISTS(SELECT 1 FROM public.memberships WHERE organization_id=org AND role='owner' AND active AND id<>OLD.id) THEN RAISE EXCEPTION 'last_owner_required'; END IF;
  END IF;
  IF TG_OP='INSERT' AND row_data->>'role'='owner' AND row_data->>'user_id'=auth.uid()::text AND NOT EXISTS(SELECT 1 FROM public.memberships WHERE organization_id=org) AND EXISTS(SELECT 1 FROM public.organizations WHERE id=org AND created_by=auth.uid()) THEN RETURN NEW; END IF;
  IF TG_OP<>'DELETE' AND (TG_OP='INSERT' OR row_data->>'role' IS DISTINCT FROM old_data->>'role' OR row_data->>'user_id' IS DISTINCT FROM old_data->>'user_id' OR row_data->>'active' IS DISTINCT FROM old_data->>'active') THEN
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
 IF TG_TABLE_NAME IN ('people','companies') AND TG_OP<>'DELETE' AND ((TG_OP='INSERT' AND (row_data->>'document_token' IS NOT NULL OR row_data->>'document_last4' IS NOT NULL OR coalesce(row_data->>'document_kind','none')<>'none')) OR (TG_OP='UPDATE' AND (row_data->>'document_token' IS DISTINCT FROM old_data->>'document_token' OR row_data->>'document_last4' IS DISTINCT FROM old_data->>'document_last4' OR row_data->>'document_kind' IS DISTINCT FROM old_data->>'document_kind'))) THEN RAISE EXCEPTION 'document_HMAC_not_provisioned' USING ERRCODE='42501'; END IF;
 IF TG_TABLE_NAME='attachments' AND TG_OP<>'DELETE' AND (split_part(row_data->>'storage_path','/',1)<>org::text OR split_part(row_data->>'storage_path','/',2)<>auth.uid()::text OR row_data->>'uploaded_by'<>auth.uid()::text OR row_data->>'storage_path' LIKE '%..%') THEN RAISE EXCEPTION 'attachment_path_or_uploader_invalid'; END IF;
 IF TG_OP='DELETE' THEN
  PERFORM public.commercial_consume_approval(org,'delete',TG_TABLE_NAME,(row_data->>'id')::uuid);
  RETURN OLD;
 END IF;
 RETURN NEW;
END $$;

CREATE FUNCTION public.commercial_relation_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r jsonb:=to_jsonb(NEW); org uuid:=NEW.organization_id; target_type text; target_id uuid; actual_owner uuid; old_r jsonb;
BEGIN
 IF TG_OP='UPDATE' THEN old_r:=to_jsonb(OLD); END IF;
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
 IF TG_TABLE_NAME='leads' AND NOT EXISTS(SELECT 1 FROM public.lead_sources WHERE organization_id=org AND id=NEW.source_id AND authorized AND nullif(trim(legal_basis),'') IS NOT NULL) THEN RAISE EXCEPTION 'authorized_lead_source_required'; END IF;
 IF TG_TABLE_NAME='notes' AND NEW.author<>auth.uid() THEN RAISE EXCEPTION 'author_mismatch'; END IF;
 IF TG_TABLE_NAME='conversations' AND NOT EXISTS(SELECT 1 FROM public.memberships WHERE organization_id=org AND user_id=NEW.assignee_user_id AND active) THEN RAISE EXCEPTION 'assignee_not_in_organization'; END IF;
 IF TG_TABLE_NAME='messages' THEN
  IF NEW.approved_by IS NOT NULL THEN RAISE EXCEPTION 'message_approval_not_available_in_phase2'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.conversations WHERE organization_id=org AND id=NEW.conversation_id AND (public.commercial_role(org)<>'seller' OR owner_user_id=auth.uid())) THEN RAISE EXCEPTION 'conversation_not_owned'; END IF;
 END IF;
 IF TG_TABLE_NAME='workflow_runs' THEN
  IF NEW.max_attempts>(SELECT max_attempts FROM public.workflows WHERE organization_id=org AND id=NEW.workflow_id) THEN RAISE EXCEPTION 'workflow_attempt_limit'; END IF;
 ELSIF TG_TABLE_NAME='workflow_steps' THEN
  IF NEW.max_attempts>(SELECT max_attempts FROM public.workflow_runs WHERE organization_id=org AND id=NEW.run_id) THEN RAISE EXCEPTION 'workflow_attempt_limit'; END IF;
  IF NEW.actor<>auth.uid() OR NEW.detail<>'{}'::jsonb THEN RAISE EXCEPTION 'workflow_detail_requires_redacted_contract'; END IF;
 ELSIF TG_TABLE_NAME='workflows' THEN
  IF NEW.active OR NEW.steps<>'[]'::jsonb OR NEW.conditions<>'{}'::jsonb THEN RAISE EXCEPTION 'workflow_execution_not_available_in_phase2'; END IF;
 ELSIF TG_TABLE_NAME='orders' THEN
  IF NEW.status<>'draft' OR NEW.paid_at IS NOT NULL THEN RAISE EXCEPTION 'payment_execution_forbidden'; END IF;
 END IF;
 IF TG_TABLE_NAME='forecasts' AND nullif(trim(NEW.limitations),'') IS NULL THEN RAISE EXCEPTION 'forecast_limitations_required'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.commercial_relation_guard() FROM PUBLIC,anon,authenticated;
DO $triggers$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['people','companies','contacts','addresses','leads','opportunities','notes','attachments','activities','entity_tags','proposals','conversations','messages','workflows','workflow_runs','workflow_steps','orders','data_subject_requests','forecasts'] LOOP
 EXECUTE format('CREATE TRIGGER commercial_relations BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.commercial_relation_guard()',t);
 END LOOP;
END $triggers$;

CREATE FUNCTION public.commercial_price_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE pi public.price_items; pt public.price_tables; proposal public.proposals; r public.orders; totals record;
BEGIN
 IF TG_TABLE_NAME='proposal_items' THEN
  SELECT * INTO pi FROM public.price_items WHERE organization_id=NEW.organization_id AND id=NEW.price_item_id FOR SHARE;
  IF NOT FOUND OR pi.product_id<>NEW.product_id THEN RAISE EXCEPTION 'catalog_price_required'; END IF;
  SELECT * INTO pt FROM public.price_tables WHERE organization_id=NEW.organization_id AND id=pi.price_table_id FOR SHARE;
  SELECT * INTO proposal FROM public.proposals WHERE organization_id=NEW.organization_id AND id=NEW.proposal_id FOR UPDATE;
  IF proposal.id IS NULL OR proposal.status<>'draft' OR (public.commercial_role(NEW.organization_id)='seller' AND proposal.owner_user_id<>auth.uid()) THEN RAISE EXCEPTION 'proposal_not_editable' USING ERRCODE='42501'; END IF;
  IF TG_OP='UPDATE' AND (NEW.proposal_id<>OLD.proposal_id OR NEW.owner_user_id<>OLD.owner_user_id) THEN RAISE EXCEPTION 'immutable_item_parent'; END IF;
  IF NOT pt.active OR pt.valid_from>clock_timestamp() OR (pt.valid_until IS NOT NULL AND pt.valid_until<=clock_timestamp()) OR NOT EXISTS(SELECT 1 FROM public.products WHERE organization_id=NEW.organization_id AND id=NEW.product_id AND active) THEN RAISE EXCEPTION 'price_table_inactive_or_expired'; END IF;
  IF NEW.unit_price_cents<>pi.amount_cents OR NEW.qty<pi.min_qty OR NEW.tax_pct<>pi.tax_pct OR NEW.discount_pct>pi.max_discount_pct OR proposal.currency<>pt.currency OR proposal.payment_terms<>pt.payment_terms THEN RAISE EXCEPTION 'catalog_price_discount_or_terms_exceeded' USING ERRCODE='23514'; END IF;
 ELSIF TG_TABLE_NAME='proposals' THEN
  IF NEW.status<>'draft' THEN RAISE EXCEPTION 'proposal_release_requires_later_approved_workflow'; END IF;
  SELECT coalesce(sum(round(qty*unit_price_cents)),0)::bigint AS subtotal,coalesce(sum(round(qty*unit_price_cents*discount_pct/100)),0)::bigint AS discount,coalesce(sum(round((round(qty*unit_price_cents)-round(qty*unit_price_cents*discount_pct/100))*tax_pct/100)),0)::bigint AS tax INTO totals FROM public.proposal_items WHERE organization_id=NEW.organization_id AND proposal_id=NEW.id;
  IF (NEW.subtotal_cents,NEW.discount_cents,NEW.tax_cents,NEW.total_cents) IS DISTINCT FROM (totals.subtotal,totals.discount,totals.tax,totals.subtotal-totals.discount+totals.tax) THEN RAISE EXCEPTION 'proposal_totals_computed_from_items' USING ERRCODE='23514'; END IF;
  IF TG_OP='UPDATE' AND EXISTS(SELECT 1 FROM public.proposal_items WHERE organization_id=NEW.organization_id AND proposal_id=NEW.id) AND (NEW.currency<>OLD.currency OR NEW.payment_terms<>OLD.payment_terms OR NEW.opportunity_id<>OLD.opportunity_id OR NEW.customer_id<>OLD.customer_id OR NEW.customer_kind<>OLD.customer_kind) THEN RAISE EXCEPTION 'proposal_terms_locked_with_items'; END IF;
  NEW.version:=CASE WHEN TG_OP='INSERT' THEN 1 ELSE OLD.version+1 END;
 ELSIF TG_TABLE_NAME='order_items' THEN
  SELECT * INTO r FROM public.orders WHERE organization_id=NEW.organization_id AND id=NEW.order_id FOR UPDATE;
  IF r.id IS NULL OR (public.commercial_role(NEW.organization_id)='seller' AND r.owner_user_id<>auth.uid()) THEN RAISE EXCEPTION 'order_not_owned'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.proposal_items WHERE organization_id=NEW.organization_id AND proposal_id=r.proposal_id AND product_id=NEW.product_id AND qty=NEW.qty AND unit_price_cents=NEW.unit_price_cents AND NEW.amount_cents=round(qty*unit_price_cents)-round(qty*unit_price_cents*discount_pct/100)+round((round(qty*unit_price_cents)-round(qty*unit_price_cents*discount_pct/100))*tax_pct/100)) THEN RAISE EXCEPTION 'order_item_must_match_proposal'; END IF;
 ELSIF TG_TABLE_NAME='orders' THEN
  SELECT * INTO proposal FROM public.proposals WHERE organization_id=NEW.organization_id AND id=NEW.proposal_id;
  IF proposal.id IS NULL OR NEW.amount_cents<>proposal.total_cents OR NEW.currency<>proposal.currency OR (public.commercial_role(NEW.organization_id)='seller' AND proposal.owner_user_id<>auth.uid()) THEN RAISE EXCEPTION 'order_must_match_proposal'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.commercial_price_guard() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER proposal_price BEFORE INSERT OR UPDATE ON public.proposal_items FOR EACH ROW EXECUTE FUNCTION public.commercial_price_guard();
CREATE TRIGGER proposal_totals BEFORE INSERT OR UPDATE ON public.proposals FOR EACH ROW EXECUTE FUNCTION public.commercial_price_guard();
CREATE TRIGGER order_price BEFORE INSERT OR UPDATE ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.commercial_price_guard();
CREATE TRIGGER order_total BEFORE INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.commercial_price_guard();

CREATE FUNCTION public.commercial_recalculate_proposal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE org uuid; proposal uuid; totals record;
BEGIN
 org:=CASE WHEN TG_OP='DELETE' THEN OLD.organization_id ELSE NEW.organization_id END;
 proposal:=CASE WHEN TG_OP='DELETE' THEN OLD.proposal_id ELSE NEW.proposal_id END;
 SELECT coalesce(sum(round(qty*unit_price_cents)),0)::bigint AS subtotal,coalesce(sum(round(qty*unit_price_cents*discount_pct/100)),0)::bigint AS discount,coalesce(sum(round((round(qty*unit_price_cents)-round(qty*unit_price_cents*discount_pct/100))*tax_pct/100)),0)::bigint AS tax INTO totals FROM public.proposal_items WHERE organization_id=org AND proposal_id=proposal;
 UPDATE public.proposals SET subtotal_cents=totals.subtotal,discount_cents=totals.discount,tax_cents=totals.tax,total_cents=totals.subtotal-totals.discount+totals.tax WHERE organization_id=org AND id=proposal;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.commercial_recalculate_proposal() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER proposal_recalculate AFTER INSERT OR UPDATE OR DELETE ON public.proposal_items FOR EACH ROW EXECUTE FUNCTION public.commercial_recalculate_proposal();

CREATE FUNCTION public.commercial_snapshot_proposal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE items jsonb;
BEGIN
 SELECT coalesce(jsonb_agg(jsonb_build_object('product_id',product_id,'qty',qty,'unit_price_cents',unit_price_cents,'discount_pct',discount_pct,'tax_pct',tax_pct) ORDER BY id),'[]'::jsonb) INTO items FROM public.proposal_items WHERE organization_id=NEW.organization_id AND proposal_id=NEW.id;
 INSERT INTO public.proposal_versions(organization_id,proposal_id,version,actor,snapshot) VALUES(NEW.organization_id,NEW.id,NEW.version,auth.uid(),jsonb_build_object('subtotal_cents',NEW.subtotal_cents,'discount_cents',NEW.discount_cents,'tax_cents',NEW.tax_cents,'total_cents',NEW.total_cents,'currency',NEW.currency,'status',NEW.status,'items',items));
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.commercial_snapshot_proposal() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER proposal_snapshot AFTER INSERT OR UPDATE ON public.proposals FOR EACH ROW EXECUTE FUNCTION public.commercial_snapshot_proposal();

CREATE FUNCTION public.commercial_snapshot_move() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  INSERT INTO public.opportunity_moves(organization_id,opportunity_id,to_stage_id,actor) VALUES(NEW.organization_id,NEW.id,NEW.stage_id,auth.uid());
 ELSIF NEW.stage_id<>OLD.stage_id THEN
  INSERT INTO public.opportunity_moves(organization_id,opportunity_id,from_stage_id,to_stage_id,actor) VALUES(NEW.organization_id,NEW.id,OLD.stage_id,NEW.stage_id,auth.uid());
 END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.commercial_snapshot_move() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER opportunity_snapshot AFTER INSERT OR UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.commercial_snapshot_move();

CREATE FUNCTION public.commercial_record_consent(p_org uuid,p_subject uuid,p_subject_kind text,p_purpose text,p_legal_basis text,p_channel text,p_granted boolean,p_source text,p_evidence_ref text DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE i uuid; entity text;
BEGIN
 PERFORM public.commercial_require_write(p_org,ARRAY['owner','admin']);
 entity:=CASE p_subject_kind WHEN 'person' THEN 'people' WHEN 'company' THEN 'companies' END;
 IF entity IS NULL OR NOT public.commercial_entity_exists(p_org,entity,p_subject) THEN RAISE EXCEPTION 'subject_not_in_organization'; END IF;
 IF p_granted IS NULL OR length(trim(p_purpose)) NOT BETWEEN 1 AND 120 OR length(trim(p_legal_basis)) NOT BETWEEN 1 AND 120 OR length(trim(p_source)) NOT BETWEEN 1 AND 120 OR length(coalesce(p_evidence_ref,''))>255 THEN RAISE EXCEPTION 'invalid_consent_fields'; END IF;
 INSERT INTO public.consent_events(organization_id,data_subject_ref,subject_kind,purpose,legal_basis,channel,granted_at,revoked_at,source,evidence_ref) VALUES(p_org,p_subject,p_subject_kind,p_purpose,p_legal_basis,p_channel,CASE WHEN p_granted THEN clock_timestamp() END,CASE WHEN NOT p_granted THEN clock_timestamp() END,p_source,p_evidence_ref) RETURNING id INTO i;
 RETURN i;
END $$;
REVOKE ALL ON FUNCTION public.commercial_record_consent(uuid,uuid,text,text,text,text,boolean,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_record_consent(uuid,uuid,text,text,text,text,boolean,text,text) TO authenticated;

CREATE FUNCTION public.commercial_agent_pipeline(p_org uuid,p_agent text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF NOT public.commercial_agent_allowed(p_org,p_agent,'pipeline.read') THEN RAISE EXCEPTION 'agent_read_grant_required' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('stage_id',s.id,'key',s.key,'count',coalesce(x.n,0),'amount_cents',coalesce(x.total,0)) ORDER BY s.position),'[]'::jsonb) INTO result FROM public.pipeline_stages s LEFT JOIN (SELECT stage_id,count(*) n,sum(amount_cents) total FROM public.opportunities WHERE organization_id=p_org GROUP BY stage_id) x ON x.stage_id=s.id WHERE s.organization_id=p_org;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.commercial_agent_pipeline(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_agent_pipeline(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.commercial_storage_access(p_path text,p_write boolean DEFAULT false,p_owner text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE org uuid;
BEGIN
 IF p_path LIKE '%..%' OR split_part(p_path,'/',1)!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN RETURN false; END IF;
 org:=split_part(p_path,'/',1)::uuid;
 IF p_write THEN RETURN public.commercial_kill_open() AND public.commercial_has_role(org,ARRAY['owner','admin','manager','seller']) AND p_owner=auth.uid()::text AND split_part(p_path,'/',2)=auth.uid()::text AND length(split_part(p_path,'/',3))>0; END IF;
 RETURN public.commercial_role(org) IS NOT NULL;
END $$;

CREATE VIEW public.customer_360 WITH (security_invoker=true) AS
WITH subjects AS (
 SELECT organization_id,id,'person'::text AS kind,display_name AS name,owner_user_id,created_at FROM public.people
 UNION ALL
 SELECT organization_id,id,'company'::text,name,owner_user_id,created_at FROM public.companies
)
SELECT s.*,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'kind',c.kind,'value',c.value,'opted_out',c.opted_out)),'[]'::jsonb) FROM public.contacts c WHERE c.organization_id=s.organization_id AND ((s.kind='person' AND c.person_id=s.id) OR (s.kind='company' AND c.company_id=s.id))) AS contacts,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'kind',a.kind,'subject',a.subject,'due_at',a.due_at,'completed_at',a.completed_at)),'[]'::jsonb) FROM public.activities a WHERE a.organization_id=s.organization_id AND a.entity_id=s.id AND a.entity_type=CASE WHEN s.kind='person' THEN 'people' ELSE 'companies' END) AS activities,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('id',o.id,'title',o.title,'stage_id',o.stage_id,'amount_cents',o.amount_cents,'currency',o.currency)),'[]'::jsonb) FROM public.opportunities o WHERE o.organization_id=s.organization_id AND ((s.kind='person' AND o.person_id=s.id) OR (s.kind='company' AND o.company_id=s.id))) AS opportunities,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'version',p.version,'status',p.status,'total_cents',p.total_cents)),'[]'::jsonb) FROM public.proposals p WHERE p.organization_id=s.organization_id AND p.customer_id=s.id AND p.customer_kind=s.kind) AS proposals,
 CASE WHEN public.commercial_has_role(s.organization_id,ARRAY['owner','admin']) THEN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',e.id,'purpose',e.purpose,'granted_at',e.granted_at,'revoked_at',e.revoked_at) ORDER BY e.created_at),'[]'::jsonb) FROM public.consent_events e WHERE e.organization_id=s.organization_id AND e.data_subject_ref=s.id AND e.subject_kind=s.kind) ELSE '[]'::jsonb END AS consents
FROM subjects s;
GRANT SELECT ON public.customer_360 TO authenticated,service_role;
REVOKE ALL ON public.customer_360 FROM anon;
COMMENT ON VIEW public.customer_360 IS 'Invoker-security view: all underlying tenant RLS applies; consent history remains admin/owner-only. Does not expose document fingerprints.';
COMMENT ON TABLE public.workflows IS 'Phase 2 metadata only; executable step definitions remain disabled until allowlisted contracts and toolRegistry orchestration are implemented.';
COMMENT ON TABLE public.lead_scores IS 'Append-only scores reserved for a future validated calculator; no arbitrary JSON append RPC is exposed.';