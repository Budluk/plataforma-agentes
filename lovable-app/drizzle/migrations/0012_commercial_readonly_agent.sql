CREATE OR REPLACE FUNCTION public.commercial_pipeline_insights(p_org uuid,p_agent text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 PERFORM public.require_operator();
 IF NOT public.commercial_kill_open() THEN RAISE EXCEPTION 'kill_switch_active_or_unreadable'; END IF;
 IF public.commercial_role(p_org) IS NULL THEN RAISE EXCEPTION 'membership_required'; END IF;
 result:=public.commercial_agent_pipeline(p_org,p_agent);
 PERFORM public.commercial_event(p_org,'agent.pipeline.read','organizations',p_org);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.commercial_pipeline_insights(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_pipeline_insights(uuid,text) TO authenticated,service_role;