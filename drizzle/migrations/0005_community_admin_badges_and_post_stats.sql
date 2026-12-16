CREATE OR REPLACE FUNCTION public.get_community_admin_ids(author_ids uuid[])
RETURNS TABLE(user_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT DISTINCT ur.user_id
  FROM public.user_roles AS ur
  WHERE ur.role = 'admin'::public.app_role
    AND ur.user_id = ANY(author_ids);
$$;

REVOKE EXECUTE ON FUNCTION public.get_community_admin_ids(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_admin_ids(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE VIEW public.community_post_stats
WITH (security_invoker = true) AS
SELECT
  c.post_id,
  count(*)::integer AS reply_count,
  max(c.created_at) AS last_reply_at
FROM public.community_comments AS c
GROUP BY c.post_id;

GRANT SELECT ON public.community_post_stats TO authenticated;