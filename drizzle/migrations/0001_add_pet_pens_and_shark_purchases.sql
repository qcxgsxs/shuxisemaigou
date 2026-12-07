ALTER TABLE public.game_saves
  ADD COLUMN pen_count integer NOT NULL DEFAULT 2,
  ADD COLUMN shark_bought integer NOT NULL DEFAULT 0;

UPDATE public.game_saves
SET
  pen_count = GREATEST(
    2,
    CEIL((
      COALESCE((pets->>'billy')::numeric, 0) +
      COALESCE((pets->>'sticky')::numeric, 0) +
      COALESCE((pets->>'mango')::numeric, 0) +
      COALESCE((pets->>'coral')::numeric, 0) +
      COALESCE((pets->>'sally')::numeric, 0) +
      COALESCE((pets->>'byron')::numeric, 0) +
      COALESCE((pets->>'fondue')::numeric, 0) +
      COALESCE((pets->>'shark')::numeric, 0)
    ) / 10.0)
  ),
  shark_bought = GREATEST(shark_total, COALESCE((pets->>'shark')::integer, 0));

ALTER TABLE public.game_saves
  ADD CONSTRAINT game_saves_pen_count_check CHECK (pen_count >= 2),
  ADD CONSTRAINT game_saves_shark_bought_check CHECK (shark_bought >= 0);

CREATE OR REPLACE FUNCTION public.save_game(
  _points double precision,
  _pets jsonb,
  _pen_count integer,
  _shark_bought integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  old_bought int;
  new_sharks int := COALESCE((_pets->>'shark')::int, 0);
  m text := to_char(now() AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM');
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  IF _pen_count < 2 THEN RAISE EXCEPTION 'at least two pens are required'; END IF;

  SELECT shark_bought INTO old_bought FROM game_saves WHERE user_id = auth.uid();

  UPDATE game_saves
  SET
    points = GREATEST(_points, 0),
    pets = _pets,
    pen_count = _pen_count,
    shark_total = GREATEST(_shark_bought, new_sharks, 0),
    shark_bought = GREATEST(_shark_bought, new_sharks, 0),
    updated_at = now()
  WHERE user_id = auth.uid();

  IF _shark_bought > COALESCE(old_bought, 0) THEN
    INSERT INTO shark_monthly(user_id, month, count)
    VALUES (auth.uid(), m, _shark_bought - COALESCE(old_bought, 0))
    ON CONFLICT (user_id, month) DO UPDATE
    SET count = shark_monthly.count + EXCLUDED.count, updated_at = now();
  END IF;
END
$function$;

REVOKE EXECUTE ON FUNCTION public.save_game(double precision, jsonb, integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_game(double precision, jsonb, integer, integer) TO authenticated, service_role;