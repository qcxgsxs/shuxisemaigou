CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE TABLE public.game_saves (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  points double precision NOT NULL DEFAULT 0,
  pets jsonb NOT NULL DEFAULT '{"billy":1}'::jsonb,
  shark_total integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.game_saves TO authenticated;
GRANT ALL ON public.game_saves TO service_role;
ALTER TABLE public.game_saves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own save read" ON public.game_saves FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.shark_monthly (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  month text NOT NULL,
  count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, month)
);
GRANT ALL ON public.shark_monthly TO service_role;
ALTER TABLE public.shark_monthly ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id, username) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email,'@',1)));
  INSERT INTO public.game_saves(user_id) VALUES (NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.save_game(_points double precision, _pets jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  old_total int;
  new_total int := COALESCE((_pets->>'shark')::int, 0);
  m text := to_char(now() AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM');
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  SELECT shark_total INTO old_total FROM game_saves WHERE user_id = auth.uid();
  UPDATE game_saves SET points = GREATEST(_points,0), pets = _pets, shark_total = GREATEST(new_total, 0), updated_at = now() WHERE user_id = auth.uid();
  IF new_total > COALESCE(old_total,0) THEN
    INSERT INTO shark_monthly(user_id, month, count) VALUES (auth.uid(), m, new_total - COALESCE(old_total,0))
    ON CONFLICT (user_id, month) DO UPDATE SET count = shark_monthly.count + EXCLUDED.count, updated_at = now();
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.save_game(double precision, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_game(double precision, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_leaderboard(_monthly boolean)
RETURNS TABLE(username text, sharks integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.username, s.shark_total FROM game_saves s JOIN profiles p ON p.id = s.user_id
   WHERE NOT _monthly AND s.shark_total > 0
  UNION ALL
  SELECT p.username, m.count FROM shark_monthly m JOIN profiles p ON p.id = m.user_id
   WHERE _monthly AND m.month = to_char(now() AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM') AND m.count > 0
  ORDER BY 2 DESC, 1 LIMIT 100;
$$;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(boolean) TO anon, authenticated;