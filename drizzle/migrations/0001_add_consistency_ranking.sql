ALTER TABLE public.profiles ADD COLUMN avatar_url text;
UPDATE public.profiles p SET avatar_url = coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture') FROM auth.users u WHERE u.id=p.id;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 INSERT INTO public.profiles (id, full_name, avatar_url) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)), COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')) ON CONFLICT (id) DO NOTHING;
 RETURN NEW;
END; $$;
CREATE INDEX IF NOT EXISTS operations_user_day_idx ON public.operations(user_id, op_at);
CREATE POLICY "authenticated ranking photos read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='ranking-avatars');
CREATE POLICY "own ranking photo insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='ranking-avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text);
CREATE POLICY "own ranking photo update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='ranking-avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text) WITH CHECK (bucket_id='ranking-avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text);
CREATE POLICY "own ranking photo delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='ranking-avatars' AND (storage.foldername(name))[1]=(select auth.uid())::text);
CREATE FUNCTION public.gamification_summary(_days jsonb, _as_of date) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE
 d jsonb; dt date; previous_day date; outcome text; score integer:=0; wins integer:=0; losses integer:=0; draws integer:=0; streak integer:=0; best integer:=0; operated integer:=0; tier text:='Iniciante'; threshold integer:=0; next_tier text:='Bronze'; target integer:=100;
BEGIN
 FOR d IN SELECT value FROM jsonb_array_elements(_days) ORDER BY value->>'day' LOOP
  dt:=(d->>'day')::date;
  IF dt>_as_of THEN CONTINUE; END IF;
  outcome:=d->>'outcome'; operated:=operated+1;
  IF outcome='win' THEN
   score:=score+100; wins:=wins+1;
   streak:=CASE WHEN previous_day=dt-1 THEN streak+1 ELSE 1 END;
   best:=greatest(best,streak);
  ELSIF outcome='loss' THEN
   score:=greatest(0,score-50); losses:=losses+1; streak:=0;
  ELSE
   score:=score+20; draws:=draws+1; streak:=0;
  END IF;
  previous_day:=dt;
 END LOOP;
 IF previous_day IS NULL OR previous_day<_as_of-1 THEN streak:=0; END IF;
 IF score>=10000 THEN tier:='Mestre'; threshold:=10000; next_tier:=NULL; target:=10000;
 ELSIF score>=6000 THEN tier:='Platina'; threshold:=6000; next_tier:='Mestre'; target:=10000;
 ELSIF score>=4000 THEN tier:='Diamante'; threshold:=4000; next_tier:='Platina'; target:=6000;
 ELSIF score>=2500 THEN tier:='Ouro'; threshold:=2500; next_tier:='Diamante'; target:=4000;
 ELSIF score>=1000 THEN tier:='Prata'; threshold:=1000; next_tier:='Ouro'; target:=2500;
 ELSIF score>=100 THEN tier:='Bronze'; threshold:=100; next_tier:='Prata'; target:=1000;
 END IF;
 RETURN jsonb_build_object('points',score,'wins',wins,'losses',losses,'draws',draws,'operated_days',operated,'current_streak',streak,'best_streak',best,'level',tier,'next_level',next_tier,'remaining',greatest(0,target-score),'progress',CASE WHEN next_tier IS NULL THEN 100 ELSE round(100.0*(score-threshold)/(target-threshold),2) END);
END; $$;
REVOKE EXECUTE ON FUNCTION public.gamification_summary(jsonb,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gamification_summary(jsonb,date) TO authenticated, service_role;
CREATE FUNCTION public.get_consistency_ranking() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE caller uuid:=(select auth.uid()); today date:=(now() AT TIME ZONE 'America/Sao_Paulo')::date; payload jsonb;
BEGIN
 IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
 WITH daily AS (
  SELECT o.user_id,(o.op_at AT TIME ZONE 'America/Sao_Paulo')::date AS day,
   CASE WHEN count(*) FILTER (WHERE o.result='win')>count(*) FILTER (WHERE o.result='loss') THEN 'win'
    WHEN count(*) FILTER (WHERE o.result='win')<count(*) FILTER (WHERE o.result='loss') THEN 'loss' ELSE 'draw' END AS outcome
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
REVOKE EXECUTE ON FUNCTION public.get_consistency_ranking() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_consistency_ranking() TO authenticated, service_role;
COMMENT ON FUNCTION public.get_consistency_ranking() IS 'Authenticated-only safe ranking projection. No emails, financial fields or operation details. Uses WIN/LOSS counts per Sao Paulo calendar day; recalculated from source rows, never mutable scores.';