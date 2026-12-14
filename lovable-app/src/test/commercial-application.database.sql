-- Run with the Cloud data-query tool; all fixtures are rolled back.
BEGIN;
DO $tests$
DECLARE actor uuid; org uuid; other_org uuid; person uuid; stage uuid; opportunity uuid; product uuid; proposal uuid; price uuid; approval uuid; record_count integer;
BEGIN
 SELECT user_id INTO actor FROM public.user_roles WHERE role='admin' LIMIT 1;
 IF actor IS NULL OR NOT public.commercial_kill_open() THEN RAISE EXCEPTION 'TEST requires an operator and open kill switch'; END IF;
 PERFORM set_config('request.jwt.claim.sub',actor::text,true);
 org:=public.commercial_create_organization('Rollback application test','rollback-application-'||gen_random_uuid());
 other_org:=public.commercial_create_organization('Rollback isolation test','rollback-isolation-'||gen_random_uuid());
 EXECUTE 'SET LOCAL ROLE authenticated';
 person:=public.commercial_save_record(org,'person','{"name":"Rollback customer","email":"rollback@example.com"}'::jsonb);
 IF NOT EXISTS(SELECT 1 FROM public.people WHERE id=person AND owner_user_id=actor AND organization_id=org) THEN RAISE EXCEPTION 'TEST owner must be authenticated actor'; END IF;
 IF (SELECT count(*) FROM public.contacts WHERE organization_id=org AND person_id=person AND value='rollback@example.com')<>1 THEN RAISE EXCEPTION 'TEST atomic contact missing'; END IF;
 SELECT id INTO stage FROM public.pipeline_stages WHERE organization_id=org AND position=1;
 opportunity:=public.commercial_save_record(org,'opportunity',jsonb_build_object('title','Rollback opportunity','person_id',person,'stage_id',stage,'amount_cents',1990,'probability',0,'expected_close_date',''));
 product:=public.commercial_save_record(org,'product','{"name":"Rollback product","sku":"ROLLBACK","amount_cents":10000,"max_discount_pct":10,"tax_pct":0}'::jsonb);
 SELECT id INTO price FROM public.price_items WHERE organization_id=org AND product_id=product;
 proposal:=public.commercial_save_record(org,'proposal',jsonb_build_object('opportunity_id',opportunity,'price_item_id',price,'qty',2,'discount_pct',10));
 IF (SELECT total_cents FROM public.proposals WHERE id=proposal)<>18000 THEN RAISE EXCEPTION 'TEST 2 x 10000 cents less 10 percent must equal 18000'; END IF;
 SELECT count(*) INTO record_count FROM public.proposals WHERE organization_id=org;
 BEGIN
  PERFORM public.commercial_save_record(org,'proposal',jsonb_build_object('opportunity_id',opportunity,'price_item_id',price,'qty',2,'discount_pct',11));
  RAISE EXCEPTION 'TEST excess discount accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 IF (SELECT count(*) FROM public.proposals WHERE organization_id=org)<>record_count THEN RAISE EXCEPTION 'TEST failed proposal must roll back parent'; END IF;
 BEGIN
  PERFORM public.commercial_save_record(other_org,'opportunity',jsonb_build_object('title','Cross tenant','person_id',person,'stage_id',stage,'amount_cents',0));
  RAISE EXCEPTION 'TEST cross tenant reference accepted';
 EXCEPTION WHEN foreign_key_violation OR insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM public.commercial_authorize_export(org,'SIM');
  RAISE EXCEPTION 'TEST export without approval accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 approval:=public.commercial_request_approval(org,'export','organizations',org);
 PERFORM public.commercial_decide_approval(org,approval,true,'SIM');
 PERFORM public.commercial_authorize_export(org,'SIM');
 BEGIN
  PERFORM public.commercial_authorize_export(org,'SIM');
  RAISE EXCEPTION 'TEST export approval reused';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM public.commercial_store_document(org,actor,person,repeat('a',64),'4725','cpf');
  RAISE EXCEPTION 'TEST authenticated document writer accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM public.commercial_pipeline_insights(org,'funnel_agent');
  RAISE EXCEPTION 'TEST agent without grant accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF NOT EXISTS(SELECT 1 FROM public.commercial_audit_events WHERE organization_id=org AND action='export.authorized') THEN RAISE EXCEPTION 'TEST export audit missing'; END IF;
 EXECUTE 'RESET ROLE';
 PERFORM public.commercial_store_document(org,actor,person,repeat('a',64),'4725','cpf');
 EXECUTE 'SET LOCAL ROLE authenticated';
 IF (SELECT last4 FROM public.commercial_documents WHERE person_id=person)<>'4725' THEN RAISE EXCEPTION 'TEST masked document read missing'; END IF;
 BEGIN
  PERFORM token FROM public.commercial_documents WHERE person_id=person;
  RAISE EXCEPTION 'TEST authenticated token read accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 IF EXISTS(SELECT 1 FROM public.commercial_documents WHERE organization_id=org) THEN RAISE EXCEPTION 'TEST foreign member reads documents'; END IF;
 BEGIN
  PERFORM public.commercial_save_record(org,'person','{"name":"Intruder","email":""}'::jsonb);
  RAISE EXCEPTION 'TEST nonoperator save accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 EXECUTE 'RESET ROLE';
 RAISE NOTICE 'Commercial application regression passed';
END $tests$;
ROLLBACK;