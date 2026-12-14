-- Run through the Cloud database data-query tool, not the migration tool.
-- Disposable JWT-sub principals exercise the real authenticated role and RLS.
-- Every fixture and approval is rolled back; no auth accounts or secrets needed.
BEGIN;
DO $tests$
DECLARE
 operator_id uuid; a uuid; b uuid; user_a uuid:=gen_random_uuid(); user_b uuid:=gen_random_uuid();
 seller uuid:=gen_random_uuid(); viewer uuid:=gen_random_uuid(); approv uuid; params jsonb;
 op_a uuid; op_b uuid; person_a uuid; person_b uuid; source_a uuid; source_b uuid;
 lead_a uuid; stage_a uuid; stage_b uuid; opportunity_a uuid; product_a uuid; prices uuid;
 price_a uuid; proposal_a uuid; item_a uuid; contact_a uuid; conversation_a uuid;
 workflow_a uuid; run_a uuid; consent_a uuid; changed integer; n integer; row_data record;
 stage_keys text[]; expected text[]:=ARRAY['lead_recebido','lead_identificado','primeiro_contato','qualificacao','reuniao_demo','proposta_enviada','negociacao','fechamento','venda_ganha','venda_perdida','pos_venda'];
BEGIN
 SELECT user_id INTO operator_id FROM public.user_roles WHERE role='admin' LIMIT 1;
 IF operator_id IS NULL THEN RAISE EXCEPTION 'TEST: operator fixture missing'; END IF;
 IF NOT public.commercial_kill_open() THEN RAISE EXCEPTION 'TEST: existing kill switch must be open; test does not release it'; END IF;
 PERFORM set_config('request.jwt.claim.sub',operator_id::text,true);
 SET LOCAL ROLE authenticated;
 a:=public.commercial_create_organization('Teste descartável A','phase2-test-'||gen_random_uuid()::text);
 b:=public.commercial_create_organization('Teste descartável B','phase2-test-'||gen_random_uuid()::text);
 SELECT array_agg(key ORDER BY position) INTO stage_keys FROM public.pipeline_stages WHERE organization_id=a;
 IF stage_keys IS DISTINCT FROM expected THEN RAISE EXCEPTION 'TEST: eleven stages in specified order'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.organizations WHERE id=a AND timezone='America/Sao_Paulo' AND currency='BRL') THEN RAISE EXCEPTION 'TEST: currency and timezone defaults'; END IF;

 FOR row_data IN SELECT * FROM (VALUES(a,user_a,'owner'),(b,user_b,'owner'),(a,seller,'seller'),(a,viewer,'viewer')) AS x(org,usr,role)
 LOOP
  params:=jsonb_build_object('table','memberships','user_id',row_data.usr::text,'role',row_data.role,'active',true);
  approv:=public.commercial_request_approval(row_data.org,'permissions','organizations',row_data.org,params);
  PERFORM public.commercial_decide_approval(row_data.org,approv,true,'SIM');
  INSERT INTO public.memberships(organization_id,user_id,role) VALUES(row_data.org,row_data.usr,row_data.role);
 END LOOP;
 SELECT id INTO op_a FROM public.memberships WHERE organization_id=a AND user_id=operator_id;
 SELECT id INTO op_b FROM public.memberships WHERE organization_id=b AND user_id=operator_id;
 FOR row_data IN SELECT * FROM (VALUES(a,user_a,op_a),(b,user_b,op_b)) AS x(org,usr,member)
 LOOP
  PERFORM set_config('request.jwt.claim.sub',row_data.usr::text,true);
  approv:=public.commercial_request_approval(row_data.org,'delete','memberships',row_data.member);
  PERFORM public.commercial_decide_approval(row_data.org,approv,true,'SIM');
  DELETE FROM public.memberships WHERE id=row_data.member;
 END LOOP;
 PERFORM set_config('request.jwt.claim.sub',user_a::text,true);
 INSERT INTO public.people(organization_id,display_name) VALUES(a,'Pessoa fictícia A') RETURNING id INTO person_a;
 INSERT INTO public.lead_sources(organization_id,key,label,authorized,legal_basis) VALUES(a,'manual','Manual',true,'consentimento') RETURNING id INTO source_a;
 INSERT INTO public.leads(organization_id,person_id,source_id) VALUES(a,person_a,source_a) RETURNING id INTO lead_a;
 SELECT id INTO stage_a FROM public.pipeline_stages WHERE organization_id=a AND position=1;
 INSERT INTO public.opportunities(organization_id,lead_id,person_id,title,stage_id,amount_cents) VALUES(a,lead_a,person_a,'Oportunidade fictícia',stage_a,10000) RETURNING id INTO opportunity_a;

 PERFORM set_config('request.jwt.claim.sub',user_b::text,true);
 INSERT INTO public.people(organization_id,display_name) VALUES(b,'Pessoa fictícia B') RETURNING id INTO person_b;
 SELECT id INTO stage_b FROM public.pipeline_stages WHERE organization_id=b AND position=1;
 INSERT INTO public.lead_sources(organization_id,key,label,authorized,legal_basis) VALUES(b,'manual','Manual',true,'consentimento') RETURNING id INTO source_b;
 IF (SELECT count(*) FROM public.people)<>1 OR EXISTS(SELECT 1 FROM public.people WHERE id=person_a) THEN RAISE EXCEPTION 'TEST: tenant B cannot read A'; END IF;
 BEGIN
  INSERT INTO public.people(organization_id,display_name) VALUES(a,'intrusão');
  RAISE EXCEPTION 'TEST: cross-tenant insert accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 UPDATE public.people SET display_name='intrusão' WHERE id=person_a;
 GET DIAGNOSTICS changed=ROW_COUNT;
 IF changed<>0 THEN RAISE EXCEPTION 'TEST: cross-tenant update accepted'; END IF;

 PERFORM set_config('request.jwt.claim.sub',user_a::text,true);
 IF (SELECT count(*) FROM public.people)<>1 OR EXISTS(SELECT 1 FROM public.customer_360 WHERE id=person_b) THEN RAISE EXCEPTION 'TEST: tenant A or customer_360 leaks B'; END IF;
 BEGIN
  INSERT INTO public.contacts(organization_id,person_id,kind,value) VALUES(a,person_b,'email','test@example.invalid');
  RAISE EXCEPTION 'TEST: cross-tenant foreign key accepted';
 EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN
  INSERT INTO public.notes(organization_id,entity_type,entity_id,body) VALUES(a,'people',person_b,'fictício');
  RAISE EXCEPTION 'TEST: cross-tenant polymorphic link accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.people SET organization_id=b WHERE id=person_a;
  RAISE EXCEPTION 'TEST: tenant identity changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 PERFORM set_config('request.jwt.claim.sub',operator_id::text,true);
 IF EXISTS(SELECT 1 FROM public.organizations WHERE id IN(a,b)) OR EXISTS(SELECT 1 FROM public.people WHERE organization_id IN(a,b)) THEN RAISE EXCEPTION 'TEST: global operator bypassed tenant membership'; END IF;
 BEGIN
  PERFORM public.commercial_authorize_export(a,'SIM');
  RAISE EXCEPTION 'TEST: global operator exported another tenant';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 PERFORM set_config('request.jwt.claim.sub',viewer::text,true);
 IF NOT EXISTS(SELECT 1 FROM public.people WHERE id=person_a) THEN RAISE EXCEPTION 'TEST: viewer cannot read own tenant'; END IF;
 BEGIN
  INSERT INTO public.people(organization_id,display_name) VALUES(a,'viewer write');
  RAISE EXCEPTION 'TEST: viewer wrote a record';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM public.commercial_request_approval(a,'export','organizations',a);
  RAISE EXCEPTION 'TEST: viewer requested approval';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 PERFORM set_config('request.jwt.claim.sub',seller::text,true);
 INSERT INTO public.people(organization_id,display_name) VALUES(a,'Pessoa do vendedor');
 UPDATE public.people SET display_name='vendedor alterou terceiro' WHERE id=person_a;
 GET DIAGNOSTICS changed=ROW_COUNT;
 IF changed<>0 THEN RAISE EXCEPTION 'TEST: seller edited another owner'; END IF;
 BEGIN
  INSERT INTO public.notes(organization_id,entity_type,entity_id,body) VALUES(a,'people',person_a,'fictício');
  RAISE EXCEPTION 'TEST: seller attached to another owner';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  INSERT INTO public.products(organization_id,sku,name) VALUES(a,'seller-price','Não permitido');
  RAISE EXCEPTION 'TEST: seller changed catalog';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 PERFORM set_config('request.jwt.claim.sub',user_a::text,true);
 params:=jsonb_build_object('table','agent_grants','agent_id','read_fixture','actions',jsonb_build_array('pipeline.read'),'autonomy','assistido','active',true);
 approv:=public.commercial_request_approval(a,'permissions','organizations',a,params);
 PERFORM public.commercial_decide_approval(a,approv,true,'SIM');
 INSERT INTO public.agent_grants(organization_id,agent_id,actions,autonomy,active) VALUES(a,'read_fixture',ARRAY['pipeline.read'],'assistido',true);
 IF jsonb_array_length(public.commercial_agent_pipeline(a,'read_fixture'))<>11 THEN RAISE EXCEPTION 'TEST: granted agent cannot read pipeline'; END IF;
 IF public.commercial_agent_allowed(a,'read_fixture','opportunity.move') THEN RAISE EXCEPTION 'TEST: read-only grant allowed mutation'; END IF;
 BEGIN
  PERFORM public.commercial_agent_pipeline(a,'no_grant_fixture');
  RAISE EXCEPTION 'TEST: ungranted agent read pipeline';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.agent_grants SET actions=ARRAY['opportunity.move'] WHERE organization_id=a AND agent_id='read_fixture';
  RAISE EXCEPTION 'TEST: grant escalation without fresh approval';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 INSERT INTO public.products(organization_id,sku,name) VALUES(a,'TEST-1','Produto fictício') RETURNING id INTO product_a;
 INSERT INTO public.price_tables(organization_id,name) VALUES(a,'Tabela de teste') RETURNING id INTO prices;
 INSERT INTO public.price_items(organization_id,price_table_id,product_id,amount_cents,max_discount_pct) VALUES(a,prices,product_a,10000,10) RETURNING id INTO price_a;
 INSERT INTO public.proposals(organization_id,opportunity_id,customer_id) VALUES(a,opportunity_a,person_a) RETURNING id INTO proposal_a;
 BEGIN
  INSERT INTO public.proposal_items(organization_id,proposal_id,product_id,price_item_id,unit_price_cents,discount_pct) VALUES(a,proposal_a,product_a,price_a,10000,11);
  RAISE EXCEPTION 'TEST: discount 11 exceeded maximum 10';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
  INSERT INTO public.proposal_items(organization_id,proposal_id,product_id,price_item_id,unit_price_cents) VALUES(a,proposal_a,product_a,price_a,1);
  RAISE EXCEPTION 'TEST: fabricated catalog price accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO public.proposal_items(organization_id,proposal_id,product_id,price_item_id,unit_price_cents,discount_pct) VALUES(a,proposal_a,product_a,price_a,10000,10) RETURNING id INTO item_a;
 IF NOT EXISTS(SELECT 1 FROM public.proposals WHERE id=proposal_a AND subtotal_cents=10000 AND discount_cents=1000 AND total_cents=9000 AND version=2) THEN RAISE EXCEPTION 'TEST: proposal totals must be 10000-1000=9000 cents'; END IF;
 IF (SELECT count(*) FROM public.proposal_versions WHERE proposal_id=proposal_a)<>2 THEN RAISE EXCEPTION 'TEST: immutable proposal versions missing'; END IF;
 BEGIN
  UPDATE public.proposals SET total_cents=1 WHERE id=proposal_a;
  RAISE EXCEPTION 'TEST: forged proposal totals accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 SELECT id INTO stage_a FROM public.pipeline_stages WHERE organization_id=a AND position=2;
 UPDATE public.opportunities SET stage_id=stage_a WHERE id=opportunity_a;
 IF (SELECT count(*) FROM public.opportunity_moves WHERE opportunity_id=opportunity_a)<>2 THEN RAISE EXCEPTION 'TEST: opportunity movement not recorded'; END IF;

 consent_a:=public.commercial_record_consent(a,person_a,'person','contato','consentimento','email',true,'teste');
 BEGIN
  UPDATE public.consent_events SET purpose='alterado' WHERE id=consent_a;
  RAISE EXCEPTION 'TEST: append-only consent changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.activity_log SET summary='alterado' WHERE organization_id=a;
  RAISE EXCEPTION 'TEST: append-only activity changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.commercial_audit_events SET summary='alterado' WHERE organization_id=a;
  RAISE EXCEPTION 'TEST: append-only audit changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.approval_events SET event='used' WHERE organization_id=a;
  RAISE EXCEPTION 'TEST: append-only approval event changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.opportunity_moves SET to_stage_id=stage_a WHERE opportunity_id=opportunity_a;
  RAISE EXCEPTION 'TEST: append-only opportunity movement changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE public.proposal_versions SET version=99 WHERE proposal_id=proposal_a;
  RAISE EXCEPTION 'TEST: append-only proposal snapshot changed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 BEGIN
  PERFORM public.commercial_authorize_export(a,'SIM');
  RAISE EXCEPTION 'TEST: export without approval';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 approv:=public.commercial_request_approval(a,'export','organizations',a);
 BEGIN
  PERFORM public.commercial_decide_approval(a,approv,true,NULL);
  RAISE EXCEPTION 'TEST: null confirmation approved';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'confirmation_SIM_required' THEN RAISE; END IF; END;
 PERFORM public.commercial_decide_approval(a,approv,true,'SIM');
 BEGIN
  PERFORM public.commercial_authorize_export(a,NULL);
  RAISE EXCEPTION 'TEST: null export confirmation accepted';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'confirmation_SIM_required' THEN RAISE; END IF; END;
 PERFORM public.commercial_authorize_export(a,'SIM');
 IF NOT EXISTS(SELECT 1 FROM public.commercial_approvals WHERE id=approv AND status='used') THEN RAISE EXCEPTION 'TEST: export approval not consumed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.commercial_audit_events WHERE organization_id=a AND action='export.authorized' AND actor=user_a) THEN RAISE EXCEPTION 'TEST: export audit missing'; END IF;
 BEGIN
  PERFORM public.commercial_authorize_export(a,'SIM');
  RAISE EXCEPTION 'TEST: export approval reused';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 IF NOT public.commercial_storage_access(a::text||'/'||user_a::text||'/test.pdf',true,user_a::text) THEN RAISE EXCEPTION 'TEST: own attachment path rejected'; END IF;
 IF public.commercial_storage_access(b::text||'/'||user_a::text||'/test.pdf',true,user_a::text) THEN RAISE EXCEPTION 'TEST: foreign attachment path allowed'; END IF;
 IF public.commercial_storage_access(a::text||'/'||user_b::text||'/test.pdf',true,user_a::text) THEN RAISE EXCEPTION 'TEST: foreign uploader folder allowed'; END IF;
 IF public.commercial_storage_access(a::text||'/../test.pdf') THEN RAISE EXCEPTION 'TEST: traversal attachment path allowed'; END IF;
 BEGIN
  UPDATE public.people SET document_token=repeat('a',64),document_last4='1234',document_kind='cpf' WHERE id=person_a;
  RAISE EXCEPTION 'TEST: client document token accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;

 INSERT INTO public.contacts(organization_id,person_id,kind,value) VALUES(a,person_a,'email','fixture@example.invalid') RETURNING id INTO contact_a;
 INSERT INTO public.conversations(organization_id,contact_id,channel) VALUES(a,contact_a,'email') RETURNING id INTO conversation_a;
 INSERT INTO public.messages(organization_id,conversation_id,body) VALUES(a,conversation_a,'Rascunho fictício');
 BEGIN
  INSERT INTO public.messages(organization_id,conversation_id,direction,body) VALUES(a,conversation_a,'outbound','Não enviar');
  RAISE EXCEPTION 'TEST: outbound message accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO public.workflows(organization_id,key,trigger) VALUES(a,'test','manual') RETURNING id INTO workflow_a;
 INSERT INTO public.workflow_runs(organization_id,workflow_id,trigger_ref,attempts) VALUES(a,workflow_a,'test',3) RETURNING id INTO run_a;
 BEGIN
  UPDATE public.workflow_runs SET attempts=4 WHERE id=run_a;
  RAISE EXCEPTION 'TEST: retry limit 3 exceeded';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
  INSERT INTO public.forecasts(organization_id,scope,period,value_cents,limitations) VALUES(a,'test','2026-11',100,'Sem base');
  RAISE EXCEPTION 'TEST: no-data forecast has invented value';
 EXCEPTION WHEN check_violation THEN NULL; END;

 -- Privileged fixture-only switch: rolled back with this whole transaction.
 RESET ROLE;
 UPDATE public.kill_switch SET engaged=true WHERE id=1;
 SET LOCAL ROLE authenticated;
 BEGIN
  INSERT INTO public.people(organization_id,display_name) VALUES(a,'Bloqueado');
  RAISE EXCEPTION 'TEST: mutation bypassed engaged kill switch';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM public.commercial_request_approval(a,'export','organizations',a);
  RAISE EXCEPTION 'TEST: approval bypassed engaged kill switch';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RESET ROLE;
 -- Also test immutable triggers as a privileged caller, not only denied grants.
 BEGIN
  UPDATE public.consent_events SET purpose='alterado' WHERE id=consent_a;
  RAISE EXCEPTION 'TEST: append-only trigger failed for privileged role';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $tests$;
ROLLBACK;