DO $grants$
DECLARE t record;
BEGIN
 FOR t IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname='organization_id' AND NOT a.attisdropped WHERE n.nspname='public' AND c.relkind='r'
 LOOP
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated',t.relname);
  IF t.relname=ANY(ARRAY['activity_log','commercial_audit_events','consent_events','approval_events','opportunity_moves','proposal_versions','lead_scores','commercial_approvals']) THEN
   EXECUTE format('GRANT SELECT ON public.%I TO authenticated',t.relname);
  ELSIF t.relname='organizations' THEN
   EXECUTE format('GRANT SELECT, UPDATE, DELETE ON public.%I TO authenticated',t.relname);
  ELSE
   EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated',t.relname);
  END IF;
  EXECUTE format('GRANT ALL ON public.%I TO service_role',t.relname);
 END LOOP;
END $grants$;
REVOKE ALL ON public.customer_360 FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.customer_360 TO authenticated,service_role;