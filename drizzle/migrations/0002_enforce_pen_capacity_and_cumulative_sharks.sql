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
  new_bought int;
  new_sharks int := COALESCE((_pets->>'shark')::int, 0);
  pet_total numeric;
  m text := to_char(now() AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM');
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  IF jsonb_typeof(_pets) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'pets must be an object'; END IF;
  IF _pen_count < 2 THEN RAISE EXCEPTION 'at least two pens are required'; END IF;

  SELECT COALESCE(SUM(value::numeric), 0) INTO pet_total
  FROM jsonb_each_text(_pets)
  WHERE key = ANY(ARRAY['billy', 'sticky', 'mango', 'coral', 'sally', 'byron', 'fondue', 'shark']);

  IF pet_total < 0 OR pet_total <> FLOOR(pet_total) THEN RAISE EXCEPTION 'pet counts must be non-negative integers'; END IF;
  IF pet_total > _pen_count::numeric * 10 THEN RAISE EXCEPTION 'not enough pen capacity'; END IF;

  SELECT shark_bought INTO old_bought FROM game_saves WHERE user_id = auth.uid();
  new_bought := GREATEST(COALESCE(old_bought, 0), _shark_bought, new_sharks, 0);

  UPDATE game_saves
  SET
    points = GREATEST(_points, 0),
    pets = _pets,
    pen_count = _pen_count,
    shark_total = new_bought,
    shark_bought = new_bought,
    updated_at = now()
  WHERE user_id = auth.uid();

  IF new_bought > COALESCE(old_bought, 0) THEN
    INSERT INTO shark_monthly(user_id, month, count)
    VALUES (auth.uid(), m, new_bought - COALESCE(old_bought, 0))
    ON CONFLICT (user_id, month) DO UPDATE
    SET count = shark_monthly.count + EXCLUDED.count, updated_at = now();
  END IF;
END
$function$;

CREATE OR REPLACE FUNCTION public.save_game(_points double precision, _pets jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  current_pens int;
  current_bought int;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  SELECT pen_count, shark_bought INTO current_pens, current_bought FROM game_saves WHERE user_id = auth.uid();
  PERFORM public.save_game(
    _points,
    _pets,
    COALESCE(current_pens, 2),
    GREATEST(COALESCE(current_bought, 0), COALESCE((_pets->>'shark')::int, 0))
  );
END
$function$;