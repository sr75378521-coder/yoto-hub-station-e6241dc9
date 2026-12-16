import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Returns only the requested authors who hold the protected admin role. */
export function useCommunityAdminIds(authorIds: string[]) {
  const uniqueIds = useMemo(() => [...new Set(authorIds)].sort(), [authorIds]);
  const key = uniqueIds.join(",");

  const { data } = useQuery({
    queryKey: ["community-admin-ids", key],
    enabled: uniqueIds.length > 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_community_admin_ids", {
        author_ids: uniqueIds,
      });
      if (error) throw error;
      return (data || []).map((row) => row.user_id);
    },
  });

  return useMemo(() => new Set(data || []), [data]);
}
