-- Supplemental Phase 2 regression assertions. Run through the Cloud data-query
-- tool; never apply this file as a migration. All fixtures are rolled back.
BEGIN;
DO $tests$
DECLARE
 operator_id uuid; org uuid; viewer uuid:=gen_random_uuid(); approv uuid;
 params jsonb; e record; prev text:=repeat('0',64); last_ts numeric:=0; expected_hash text;
 t record; workflow uuid; request_id uuid;
BEGIN
 -- Structural assertions must inspect real privileges, not just policy text.
 FOR t IN SELECT c.oid,c.relname,c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname='organization_id' AND NOT a.attisdropped WHERE n.nspname='public' AND c.relkind='r'
 LOOP
  IF NOT t.relrowsecurity THEN RAISE EXCEPTION 'TEST: RLS disabled on %',t.relname; END IF;
  IF has_table_privilege('anon',t.oid,'SELECT') OR has_table_privilege('anon',t.oid,'INSERT') OR has_table_privilege('anon',t.oid,'UPDATE') OR has_table_privilege('anon',t.oid,'DELETE') OR has_table_privilege('anon',t.oid,'TRUNCATE') THEN RAISE EXCEPTION 'TEST: inherited anonymous privilege on %',t.relname; END IF;
  IF has_table_privilege('authenticated',t.oid,'TRUNCATE') THEN RAISE EXCEPTION 'TEST: authenticated truncate on %',t.relname; END IF;
 END LOOP;
 IF has_function_privilege('authenticated','public.commercial_event(uuid,text,text,uuid,text)','EXECUTE') THEN RAISE EXCEPTION 'TEST: private audit append exposed'; END IF;
 IF has_function_privilege('authenticated','public.commercial_consume_approval(uuid,text,text,uuid,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'TEST: private approval consumption exposed'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname LIKE 'commercial_%' AND p.prosecdef AND has_function_privilege('anon',p.oid,'EXECUTE')) THEN RAISE EXCEPTION 'TEST: anonymous commercial definer callable'; END IF;
 SELECT user_id INTO operator_id FROM public.user_roles WHERE role='admin' LIMIT 1;
 IF operator_id IS NULL THEN RAISE EXCEPTION 'TEST: operator fixture missing'; END IF;
 PERFORM set_config('request.jwt.claim.sub',operator_id::text,true);
 SET LOCAL ROLE authenticated;
 org:=public.commercial_create_organization('Auditoria descartável','phase2-audit-'||gen_random_uuid()::text);
 params:=jsonb_build_object('table','memberships','user_id',viewer::text,'role','viewer','active',true);
 approv:=public.commercial_request_approval(org,'permissions','organizations',org,params);
 PERFORM public.commercial_decide_approval(org,approv,true,'SIM');
 INSERT INTO public.memberships(organization_id,user_id,role) VALUES(org,viewer,'viewer');
 INSERT INTO public.workflows(organization_id,key,trigger) VALUES(org,'test','manual') RETURNING id INTO workflow;
 INSERT INTO public.retention_policies(organization_id,entity_type,retention_days,basis) VALUES(org,'people',365,'teste');
 INSERT INTO public.forecasts(organization_id,scope,period,limitations) VALUES(org,'pipeline','2026-11','Sem dados suficientes');
 PERFORM set_config('request.jwt.claim.sub',viewer::text,true);
 IF EXISTS(SELECT 1 FROM public.workflows WHERE organization_id=org) THEN RAISE EXCEPTION 'TEST: viewer read admin workflows'; END IF;
 IF EXISTS(SELECT 1 FROM public.retention_policies WHERE organization_id=org) THEN RAISE EXCEPTION 'TEST: viewer read admin retention'; END IF;
 IF EXISTS(SELECT 1 FROM public.forecasts WHERE organization_id=org) THEN RAISE EXCEPTION 'TEST: viewer read admin forecast'; END IF;
 PERFORM set_config('request.jwt.claim.sub',operator_id::text,true);
 IF NOT EXISTS(SELECT 1 FROM public.workflows WHERE id=workflow) THEN RAISE EXCEPTION 'TEST: owner cannot read workflows'; END IF;
 FOR e IN SELECT * FROM public.commercial_audit_events WHERE organization_id=org ORDER BY ts_exact,id
 LOOP
  IF e.prev_hash<>prev THEN RAISE EXCEPTION 'TEST: commercial previous hash chain broken'; END IF;
  IF e.ts_exact<=last_ts THEN RAISE EXCEPTION 'TEST: exact audit timestamps not increasing'; END IF;
  expected_hash:=encode(sha256(convert_to(prev||jsonb_build_object('run_id',e.run_id,'organization_id',e.organization_id,'actor',e.actor,'action',e.action,'entity_type',e.entity_type,'entity_id',e.entity_id,'summary',e.summary,'ts_exact',e.ts_exact,'result',e.result)::text,'UTF8')),'hex');
  IF e.hash<>expected_hash THEN RAISE EXCEPTION 'TEST: commercial audit hash does not recompute'; END IF;
  IF e.summary<>('commercial.'||e.action) THEN RAISE EXCEPTION 'TEST: audit includes non-redacted content'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.activity_log WHERE organization_id=org AND run_id=e.run_id AND ts_exact=e.ts_exact AND actor=e.actor) THEN RAISE EXCEPTION 'TEST: activity and audit run not linked'; END IF;
  prev:=e.hash; last_ts:=e.ts_exact;
 END LOOP;
 IF last_ts=0 THEN RAISE EXCEPTION 'TEST: audit fixture empty'; END IF;
END $tests$;
ROLLBACK;