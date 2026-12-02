CREATE FUNCTION public.gamification_day_outcome(_wins bigint, _losses bigint) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT CASE WHEN _wins>_losses THEN 'win' WHEN _wins<_losses THEN 'loss' ELSE 'draw' END $$;
REVOKE EXECUTE ON FUNCTION public.gamification_day_outcome(bigint,bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gamification_day_outcome(bigint,bigint) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.get_consistency_ranking() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE caller uuid:=(select auth.uid()); today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date; payload jsonb;
BEGIN
 IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
 WITH daily AS (
  SELECT o.user_id,(o.op_at AT TIME ZONE 'America/Sao_Paulo')::date AS day,
   public.gamification_day_outcome(count(*) FILTER (WHERE o.result='win'),count(*) FILTER (WHERE o.result='loss')) AS outcome
  FROM public.operations o WHERE o.op_at<=now() GROUP BY o.user_id,(o.op_at AT TIME ZONE 'America/Sao_Paulo')::date
 ), day_lists AS (
  SELECT user_id,jsonb_agg(jsonb_build_object('day',day,'outcome',outcome) ORDER BY day) AS days FROM daily GROUP BY user_id
 ), summaries AS (
  SELECT p.id,coalesce(nullif(btrim(p.full_name),''),'Participante') AS name,p.avatar_url,coalesce(l.days,'[]'::jsonb) AS days,
   public.gamification_summary(coalesce(l.days,'[]'::jsonb),today) AS stats
  FROM public.profiles p LEFT JOIN day_lists l ON l.user_id=p.id
 ), ranked AS (
  SELECT *, row_number() OVER (ORDER BY (stats->>'points')::integer DESC,(stats->>'wins')::integer DESC,(stats->>'best_streak')::integer DESC,(stats->>'operated_days')::integer DESC,id) AS position FROM summaries
 )
 SELECT jsonb_build_object('participants',coalesce(jsonb_agg(stats || jsonb_build_object('name',name,'avatar_url',avatar_url,'position',position,'is_me',id=caller) ORDER BY position),'[]'::jsonb),
  'my_days',coalesce((SELECT days FROM ranked WHERE id=caller),'[]'::jsonb),'as_of',today,'updated_at',now()) INTO payload FROM ranked;
 RETURN payload;
END; $$;