DO $policies$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['workflows','workflow_runs','workflow_steps','data_subject_requests','retention_policies','forecasts'] LOOP
  EXECUTE format('ALTER POLICY tenant_read ON public.%I USING (public.commercial_has_role(organization_id,ARRAY[''owner'',''admin'']))',t);
 END LOOP;
END $policies$;
CREATE OR REPLACE FUNCTION public.commercial_event(p_org uuid,p_action text,p_type text,p_entity uuid,p_result text DEFAULT 'ok') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE run uuid:=gen_random_uuid(); prev text; last_ts numeric; h text; ts numeric; summary text:='commercial.'||p_action;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'identity_required' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_org::text,0));
 SELECT hash,ts_exact INTO prev,last_ts FROM public.commercial_audit_events WHERE organization_id=p_org ORDER BY ts_exact DESC,id DESC LIMIT 1;
 prev:=coalesce(prev,repeat('0',64));
 ts:=greatest(extract(epoch FROM clock_timestamp()),coalesce(last_ts,0)+0.000001);
 h:=encode(sha256(convert_to(prev||jsonb_build_object('run_id',run,'organization_id',p_org,'actor',auth.uid(),'action',p_action,'entity_type',p_type,'entity_id',p_entity,'summary',summary,'ts_exact',ts,'result',p_result)::text,'UTF8')),'hex');
 INSERT INTO public.commercial_audit_events(organization_id,run_id,actor,action,entity_type,entity_id,summary,ts_exact,result,prev_hash,hash) VALUES(p_org,run,auth.uid(),p_action,p_type,p_entity,summary,ts,p_result,prev,h);
 INSERT INTO public.activity_log(organization_id,run_id,actor,action,entity_type,entity_id,summary,ts_exact,result) VALUES(p_org,run,auth.uid(),p_action,p_type,p_entity,summary,ts,p_result);
 RETURN run;
END $$;