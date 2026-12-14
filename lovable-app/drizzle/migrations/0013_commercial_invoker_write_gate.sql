DO $migration$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.commercial_save_record(uuid,text,jsonb)'::regprocedure) INTO definition;
 definition:=replace(definition,'PERFORM public.commercial_require_write(p_org,allowed);', 'IF NOT public.commercial_has_role(p_org,allowed) THEN RAISE EXCEPTION ''membership_role_required'' USING ERRCODE=''42501''; END IF; IF NOT public.commercial_kill_open() THEN RAISE EXCEPTION ''kill_switch_active_or_unreadable'' USING ERRCODE=''42501''; END IF;');
 EXECUTE definition;
END $migration$;