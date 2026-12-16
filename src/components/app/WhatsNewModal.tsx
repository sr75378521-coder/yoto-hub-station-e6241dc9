import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "yoto_last_seen_news_id";

export function WhatsNewModal() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const {
    data: user,
    isLoading: isUserLoading,
    error: userError,
  } = useQuery({
    queryKey: ["announcement-modal-user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user;
    },
    staleTime: 1000 * 60 * 5,
  });

  // Fetch the latest published news post
  const { data: latestPost, error: latestPostError } = useQuery({
    queryKey: ["latest-news-post-popup"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("news_posts")
        .select("id, title, body, created_at")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });

  const {
    data: isDismissed,
    isLoading: isDismissalLoading,
    error: dismissalError,
  } = useQuery({
    queryKey: ["announcement-dismissal", user?.id, latestPost?.id],
    enabled: !!user?.id && !!latestPost?.id,
    queryFn: async () => {
      if (!user?.id || !latestPost?.id) throw new Error("Announcement is unavailable");
      const { data, error } = await supabase
        .from("announcement_dismissals")
        .select("post_id")
        .eq("user_id", user.id)
        .eq("post_id", latestPost.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !latestPost?.id) throw new Error("Announcement is unavailable");
      const { error } = await supabase
        .from("announcement_dismissals")
        .insert({ user_id: user.id, post_id: latestPost.id });
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["announcement-dismissal", user?.id, latestPost?.id],
      });
      setOpen(false);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not dismiss"),
  });

  useEffect(() => {
    if (userError) toast.error("Could not check your announcement status");
  }, [userError]);

  useEffect(() => {
    if (latestPostError) toast.error("Could not load the latest announcement");
  }, [latestPostError]);

  useEffect(() => {
    if (dismissalError) toast.error("Could not check whether you dismissed this announcement");
  }, [dismissalError]);

  useEffect(() => {
    if (isUserLoading || !latestPost) return;
    if (user?.id) {
      if (!isDismissalLoading && !dismissalError && !isDismissed) setOpen(true);
      return;
    }

    if (localStorage.getItem(STORAGE_KEY) !== latestPost.id) setOpen(true);
  }, [dismissalError, isDismissalLoading, isDismissed, isUserLoading, latestPost, user?.id]);

  const handleDismiss = () => {
    if (!latestPost) return;
    if (user?.id) {
      if (dismissMutation.isPending) return;
      dismissMutation.mutate();
    } else {
      localStorage.setItem(STORAGE_KEY, latestPost.id);
      setOpen(false);
    }
  };

  if (!latestPost || latestPostError || userError || dismissalError) return null;

  return (
    <Dialog open={open} onOpenChange={(val) => !val && handleDismiss()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="secondary" className="gap-1 text-xs">
              <Sparkles className="size-3 text-amber-500" />
              What's New
            </Badge>
            <span className="text-xs text-muted-foreground">
              {new Date(latestPost.created_at).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
          <DialogTitle className="text-xl font-bold leading-tight">{latestPost.title}</DialogTitle>
          <DialogDescription className="sr-only">
            Announcement popup for Yoto Control Center updates.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto border-y my-2">
          {latestPost.body}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          <Link
            to="/news"
            search={{ view: undefined, q: undefined }}
            onClick={handleDismiss}
            className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
          >
            All Updates <ArrowRight className="size-3" />
          </Link>
          <Button
            onClick={handleDismiss}
            className="gap-1.5"
            disabled={dismissMutation.isPending || (!!user?.id && isDismissalLoading)}
          >
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
