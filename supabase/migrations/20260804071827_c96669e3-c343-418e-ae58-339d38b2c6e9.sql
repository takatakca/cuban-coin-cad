CREATE OR REPLACE FUNCTION public.notify_admins(
  p_title text,
  p_message text,
  p_type text DEFAULT 'info',
  p_link text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer := 0;
BEGIN
  IF p_type IS NULL OR p_type NOT IN ('info','success','warning','danger') THEN
    RAISE EXCEPTION 'invalid notification type: %', p_type;
  END IF;
  IF p_title IS NULL OR btrim(p_title) = '' THEN
    RAISE EXCEPTION 'title is required';
  END IF;
  IF p_message IS NULL OR btrim(p_message) = '' THEN
    RAISE EXCEPTION 'message is required';
  END IF;

  WITH admins AS (
    SELECT DISTINCT ur.user_id
    FROM public.user_roles ur
    WHERE ur.role = 'admin'
  ), ins AS (
    INSERT INTO public.notifications (user_id, title, message, type, link)
    SELECT a.user_id, btrim(p_title), btrim(p_message), p_type::notification_type, p_link
    FROM admins a
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = a.user_id
        AND n.title = btrim(p_title)
        AND coalesce(n.message,'') = btrim(p_message)
        AND n.created_at > now() - interval '1 minute'
    )
    RETURNING 1
  )
  SELECT count(*) INTO v_count FROM ins;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_admins(text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.notify_admins(text, text, text, text) FROM anon;
REVOKE ALL ON FUNCTION public.notify_admins(text, text, text, text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.notify_admins(text, text, text, text) TO service_role;