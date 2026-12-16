import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MessagesSquare,
  Pin,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Loader2,
  Clock,
  MessageCircle,
  Send,
  User,
  ShieldCheck,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useCommunityAdminIds } from "@/hooks/useCommunityAdminIds";
import { toast } from "sonner";

interface PostItem {
  id: string;
  title: string;
  body: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  status: string;
  pinned: boolean;
  created_at: string;
}

interface CommentItem {
  id: string;
  post_id: string;
  user_id: string;
  author_name: string;
  author_avatar: string | null;
  body: string;
  created_at: string;
}

interface PostStats {
  post_id: string | null;
  reply_count: number | null;
  last_reply_at: string | null;
}

export const Route = createFileRoute("/_authenticated/news")({
  validateSearch: (search: Record<string, unknown>) => ({
    view: typeof search["view"] === "string" ? search["view"] : undefined,
    q: typeof search["q"] === "string" ? search["q"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Community · Yoto Control Center" },
      {
        name: "description",
        content:
          "Connect with Yoto families, share card ideas, ask questions, and discover community tips.",
      },
      { property: "og:title", content: "Community · Yoto Control Center" },
      {
        property: "og:description",
        content: "A welcoming space for Yoto families to share ideas, questions, and tips.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CommunityPage,
});

function formatRelativeDate(value: string) {
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (elapsedMinutes < 1) return "just now";
  if (elapsedMinutes < 60)
    return `${elapsedMinutes} ${elapsedMinutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.floor(elapsedMinutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function AdminBadge() {
  return (
    <Badge
      variant="secondary"
      className="h-5 shrink-0 gap-1 rounded-full bg-community-chip px-2 py-0 text-[10px] font-semibold text-community-foreground shadow-none"
    >
      <ShieldCheck className="size-3" aria-hidden="true" /> Admin
    </Badge>
  );
}

function PixelHeart() {
  return (
    <svg
      viewBox="0 0 18 16"
      className="size-14 shrink-0 text-primary"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M2 0h4v2h6V0h4v2h2v8h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0V2h2V0zm2 4v2h2V4H4zm8 0v2h2V4h-2zM5 8v2h2v2h4v-2h2V8h-2v2H7V8H5z"
      />
      <path
        fill="var(--community-banner-foreground)"
        d="M4 4h2v2H4V4zm8 0h2v2h-2V4zM6 9h2v2h2V9h2v2h-2v2H8v-2H6V9z"
      />
    </svg>
  );
}

function CommunityPage() {
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();
  const searchParams = Route.useSearch();
  const navigate = Route.useNavigate();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(Boolean(searchParams.q));
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState("");
  const [expandedPosts, setExpandedPosts] = useState<Record<string, boolean>>({});
  const [profileName, setProfileName] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("");
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});

  const { data: user } = useQuery({
    queryKey: ["current-user-auth"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["community-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("news_posts")
        .select("*")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as PostItem[];
    },
  });

  const { data: postStats = [] } = useQuery({
    queryKey: ["community-post-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.from("community_post_stats").select("*");
      if (error) throw error;
      return (data || []) as PostStats[];
    },
  });

  const postAuthorIds = useMemo(() => posts.map((post) => post.author_id), [posts]);
  const adminAuthorIds = useCommunityAdminIds(postAuthorIds);
  const statsByPost = useMemo(() => {
    const map = new Map<string, PostStats>();
    for (const stats of postStats) {
      if (stats.post_id) map.set(stats.post_id, stats);
    }
    return map;
  }, [postStats]);

  const requestedView = searchParams.view ?? "";
  const activeView = ["latest", "activity", "hot"].includes(requestedView)
    ? requestedView
    : "latest";

  const visiblePosts = useMemo(() => {
    const query = searchParams.q ?? "";
    const searchText = query.trim().toLowerCase();
    const filtered = posts.filter((post) => {
      if (!searchText) return true;
      return `${post.title} ${post.body} ${post.author_name}`.toLowerCase().includes(searchText);
    });

    return [...filtered].sort((a, b) => {
      if (activeView === "hot") {
        const replyDifference =
          (statsByPost.get(b.id)?.reply_count ?? 0) - (statsByPost.get(a.id)?.reply_count ?? 0);
        if (replyDifference) return replyDifference;
      }
      if (activeView === "activity") {
        const aActivity = statsByPost.get(a.id)?.last_reply_at ?? a.created_at;
        const bActivity = statsByPost.get(b.id)?.last_reply_at ?? b.created_at;
        return new Date(bActivity).getTime() - new Date(aActivity).getTime();
      }
      if (a.pinned !== b.pinned) return Number(b.pinned) - Number(a.pinned);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [activeView, posts, searchParams.q, statsByPost]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const authorName =
        user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Yoto Family";
      const authorAvatar = user?.user_metadata?.avatar_url || null;

      if (editingPost) {
        const { error } = await supabase
          .from("news_posts")
          .update({
            title: title.trim(),
            body: body.trim(),
            pinned: isAdmin ? pinned : false,
          })
          .eq("id", editingPost.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("news_posts").insert({
          title: title.trim(),
          body: body.trim(),
          pinned: isAdmin ? pinned : false,
          status: isAdmin ? "approved" : "pending",
          author_name: authorName,
          author_avatar: authorAvatar,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community-posts"] });
      setDialogOpen(false);
      resetForm();
      toast.success(
        isAdmin
          ? "Post published!"
          : "Your post was submitted and is pending review by a moderator!",
      );
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to save post");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("news_posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community-posts"] });
      queryClient.invalidateQueries({ queryKey: ["community-post-stats"] });
      toast.success("Post removed");
    },
  });

  const profileMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: profileName.trim(),
          avatar_url: profileAvatar.trim(),
        },
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["current-user-auth"] });
      setProfileOpen(false);
      toast.success("Profile updated!");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not update profile");
    },
  });

  const resetForm = () => {
    setTitle("");
    setBody("");
    setPinned(false);
    setEditingPost(null);
    setError("");
  };

  const openNewPost = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleEdit = (post: PostItem) => {
    setEditingPost(post);
    setTitle(post.title);
    setBody(post.body);
    setPinned(post.pinned);
    setDialogOpen(true);
  };

  const currentDisplayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";
  const currentAvatar = user?.user_metadata?.avatar_url || "";

  const openProfile = () => {
    setProfileName(currentDisplayName);
    setProfileAvatar(currentAvatar);
    setProfileOpen(true);
  };

  const updateSearch = (value: string) => {
    void navigate({
      to: ".",
      replace: true,
      search: (previous) => ({ ...previous, q: value }),
    });
  };

  return (
    <AppShell title="Community" mainClassName="bg-community-page">
      <div className="community-space mx-auto max-w-[1240px]">
        <section
          className="flex flex-col gap-6 rounded-lg bg-community-banner px-6 py-6 text-community-banner-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8"
          aria-labelledby="community-heading"
        >
          <div className="flex min-w-0 items-center gap-5">
            <PixelHeart />
            <h2 id="community-heading" className="text-3xl font-bold leading-tight sm:text-4xl">
              Community
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={openNewPost}
              className="h-11 gap-2 rounded-lg bg-community-card px-4 text-community-foreground shadow-sm hover:bg-community-card/80"
            >
              <Plus className="size-4" /> New Post
            </Button>
            <Button
              onClick={openProfile}
              className="h-11 gap-2 rounded-lg bg-community-card px-4 text-community-foreground shadow-sm hover:bg-community-card/80"
            >
              <User className="size-4" /> My Profile
            </Button>
            <Button
              onClick={() => {
                setSearchOpen((current) => !current);
                if (searchOpen) updateSearch("");
              }}
              aria-expanded={searchOpen}
              aria-controls="community-search"
              className="h-11 gap-2 rounded-lg bg-community-card px-4 text-community-foreground shadow-sm hover:bg-community-card/80"
            >
              <Search className="size-4" /> Search
            </Button>
          </div>
        </section>

        <section className="pt-8" aria-label="About this community">
          <p className="max-w-5xl text-sm font-bold leading-6">
            Ask the community a question, highlight a hidden gem from your playlists, share your
            inspirational storage solutions... the floor is yours!
          </p>
          <p className="mt-4 text-sm italic leading-6">
            New posts are reviewed by a moderator.{" "}
            <button
              type="button"
              onClick={openNewPost}
              className="text-primary underline underline-offset-2"
            >
              Add your post
            </button>{" "}
            to join the conversation.
          </p>
        </section>

        <h3 className="mt-8 text-xl font-bold">Latest</h3>
        <div className="mt-5 flex flex-wrap gap-1" role="tablist" aria-label="Discussion sorting">
          {[
            ["latest", "What's new?"],
            ["activity", "Recent activity"],
            ["hot", "Hot topics"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={activeView === value}
              onClick={() =>
                void navigate({
                  to: ".",
                  replace: true,
                  search: (previous) => ({ ...previous, view: value }),
                })
              }
              className={`rounded-md px-5 py-3 text-sm font-medium transition-colors ${
                activeView === value
                  ? "bg-community-chip text-community-foreground"
                  : "text-community-foreground hover:bg-community-chip/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {searchOpen && (
          <div id="community-search" className="relative mt-4 max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              aria-label="Search discussions"
              placeholder="Search discussions, ideas, and members..."
              value={searchParams.q}
              onChange={(event) => updateSearch(event.target.value)}
              className="h-11 border-transparent bg-community-card pl-10 text-community-foreground shadow-sm"
            />
          </div>
        )}

        <div className="mt-5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="mt-3 text-sm">Loading community posts...</p>
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="rounded-xl bg-community-card px-6 py-16 text-center">
              <MessagesSquare className="mx-auto size-12 text-muted-foreground/40" />
              <h3 className="mt-4 text-lg font-semibold">
                {searchParams.q ? "No matching discussions" : "No discussions yet"}
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                {searchParams.q
                  ? "Try another search or start a new discussion about it."
                  : "Be the first to share a question, idea, or favorite card combination!"}
              </p>
              <Button onClick={openNewPost} className="mt-6 gap-2">
                <Plus className="size-4" /> Start a Discussion
              </Button>
            </div>
          ) : (
            <div className="grid items-stretch gap-3 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {visiblePosts.map((post) => {
                const isOwner = user?.id === post.author_id;
                const isPending = post.status === "pending";
                const authorIsAdmin = adminAuthorIds.has(post.author_id);
                const stats = statsByPost.get(post.id);
                const replyCount = stats?.reply_count ?? 0;

                return (
                  <article
                    key={post.id}
                    className={`relative flex min-h-[350px] min-w-0 flex-col rounded-xl border bg-community-card p-6 text-community-foreground transition-shadow hover:shadow-sm ${
                      post.pinned ? "border-community-banner" : "border-transparent"
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`View discussion: ${post.title}`}
                      aria-haspopup="dialog"
                      onClick={() => setSelectedPost(post)}
                      className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    />
                    <div className="relative z-10 flex min-h-0 flex-1 flex-col pointer-events-none">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          {post.author_avatar ? (
                            <img
                              src={post.author_avatar}
                              alt={post.author_name}
                              width={48}
                              height={48}
                              loading="lazy"
                              className="size-12 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-community-chip text-sm font-semibold text-community-foreground">
                              {(post.author_name || "M").slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="break-words text-sm font-medium">
                                {post.author_name}
                              </span>
                              {authorIsAdmin && <AdminBadge />}
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {formatRelativeDate(post.created_at)}
                            </p>
                          </div>
                        </div>

                        {(isAdmin || isOwner) && (
                          <div className="flex shrink-0 items-center">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="pointer-events-auto relative z-10 size-8 text-community-foreground hover:bg-community-chip/60"
                              aria-label={`Edit ${post.title}`}
                              onClick={() => handleEdit(post)}
                            >
                              <Edit3 className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${post.title}`}
                              className="pointer-events-auto relative z-10 size-8 text-destructive hover:bg-destructive/10"
                              onClick={() => {
                                if (confirm("Delete this post?")) {
                                  deleteMutation.mutate(post.id);
                                }
                              }}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>

                      <h3 className="mt-5 break-words text-xl font-bold leading-7 text-community-foreground">
                        {post.title}
                      </h3>
                      <div
                        id={`post-body-${post.id}`}
                        className={`mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-community-foreground/90 ${
                          expandedPosts[post.id] ? "" : "line-clamp-4"
                        }`}
                      >
                        {post.body}
                      </div>
                      {(post.body.length > 240 || post.body.split("\n").length > 4) && (
                        <button
                          type="button"
                          className="pointer-events-auto relative z-10 mt-2 self-start text-xs font-medium text-primary hover:underline"
                          aria-expanded={!!expandedPosts[post.id]}
                          aria-controls={`post-body-${post.id}`}
                          onClick={() =>
                            setExpandedPosts((previous) => ({
                              ...previous,
                              [post.id]: !previous[post.id],
                            }))
                          }
                        >
                          {expandedPosts[post.id] ? "Read less" : "Read more"}
                        </button>
                      )}

                      {(isPending || post.pinned) && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {isPending && (
                            <Badge
                              variant="outline"
                              className="gap-1 border-transparent bg-community-chip text-xs text-community-foreground"
                            >
                              <Clock className="size-3" /> Pending Review
                            </Badge>
                          )}
                          {post.pinned && (
                            <Badge
                              variant="secondary"
                              className="gap-1 bg-community-chip text-xs text-community-foreground"
                            >
                              <Pin className="size-3 text-primary" /> Pinned
                            </Badge>
                          )}
                        </div>
                      )}

                      <div className="mt-auto flex flex-wrap items-center gap-4 pt-5 text-xs text-community-foreground">
                        {!isPending && (
                          <button
                            type="button"
                            className="pointer-events-auto relative z-10 flex items-center gap-1.5 rounded-sm hover:text-primary"
                            aria-label={`${expandedComments[post.id] ? "Hide" : "View"} replies for ${post.title}`}
                            aria-expanded={!!expandedComments[post.id]}
                            onClick={() =>
                              setExpandedComments((previous) => ({
                                ...previous,
                                [post.id]: !previous[post.id],
                              }))
                            }
                          >
                            <MessageCircle className="size-4" />
                            <span>{replyCount}</span>
                            <span className="sr-only">
                              {replyCount === 1 ? "reply" : "replies"}
                            </span>
                          </button>
                        )}
                        {!isPending && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-haspopup="dialog"
                            className="pointer-events-auto relative z-10 h-8 gap-1.5 px-2 text-xs"
                            onClick={() => setSelectedPost(post)}
                          >
                            <MessagesSquare className="size-3.5" /> View discussion
                          </Button>
                        )}
                        <span className="flex items-center gap-1.5">
                          <Calendar className="size-4" />
                          {formatRelativeDate(post.created_at)}
                        </span>
                      </div>

                      {expandedComments[post.id] && !isPending && (
                        <div className="pointer-events-auto relative z-10 mt-4 border-t border-border/60 pt-3">
                          <CommentsThread
                            postId={post.id}
                            currentUserId={user?.id}
                            isAdmin={isAdmin}
                            currentUser={{
                              name: currentDisplayName,
                              avatar: currentAvatar,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <Dialog
          open={!!selectedPost}
          onOpenChange={(open) => {
            if (!open) setSelectedPost(null);
          }}
        >
          <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
            {selectedPost && (
              <>
                <DialogHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {selectedPost.author_avatar ? (
                        <img
                          src={selectedPost.author_avatar}
                          alt={selectedPost.author_name}
                          width={44}
                          height={44}
                          className="size-11 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-community-chip text-sm font-semibold text-community-foreground">
                          {(selectedPost.author_name || "M").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{selectedPost.author_name}</span>
                          {adminAuthorIds.has(selectedPost.author_id) && <AdminBadge />}
                          {selectedPost.pinned && (
                            <Badge variant="secondary" className="gap-1">
                              <Pin className="size-3" /> Pinned
                            </Badge>
                          )}
                          {selectedPost.status === "pending" && (
                            <Badge variant="outline" className="gap-1">
                              <Clock className="size-3" /> Pending Review
                            </Badge>
                          )}
                        </div>
                        <DialogDescription>
                          {formatRelativeDate(selectedPost.created_at)}
                        </DialogDescription>
                      </div>
                    </div>
                    {(isAdmin || user?.id === selectedPost.author_id) && (
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${selectedPost.title}`}
                          onClick={() => {
                            const post = selectedPost;
                            setSelectedPost(null);
                            handleEdit(post);
                          }}
                        >
                          <Edit3 className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${selectedPost.title}`}
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            if (confirm("Delete this post?")) {
                              deleteMutation.mutate(selectedPost.id);
                              setSelectedPost(null);
                            }
                          }}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <DialogTitle className="break-words pt-3 text-2xl">
                    {selectedPost.title}
                  </DialogTitle>
                </DialogHeader>

                <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-community-foreground/90">
                  {selectedPost.body}
                </div>

                {selectedPost.status === "pending" ? (
                  <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                    Replies will be available after this post is approved.
                  </p>
                ) : (
                  <section className="border-t pt-4" aria-label="Discussion replies">
                    <h3 className="mb-3 text-lg font-semibold">Replies</h3>
                    <CommentsThread
                      postId={selectedPost.id}
                      currentUserId={user?.id}
                      isAdmin={isAdmin}
                      currentUser={{
                        name: currentDisplayName,
                        avatar: currentAvatar,
                      }}
                    />
                  </section>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>{editingPost ? "Edit Post" : "Create Community Discussion"}</DialogTitle>
              <DialogDescription>
                {isAdmin
                  ? "As an admin, your post will publish immediately."
                  : "Posts are held for review by a moderator before appearing publicly."}
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!title.trim() || !body.trim()) {
                  setError("Title and message are required.");
                  return;
                }
                saveMutation.mutate();
              }}
              className="space-y-4 pt-2"
            >
              {error && (
                <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="community-post-title"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Title
                </label>
                <Input
                  id="community-post-title"
                  placeholder="e.g., Favorite bedtime stories with Spark Studio?"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={160}
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="community-post-body"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Your Message
                </label>
                <Textarea
                  id="community-post-body"
                  placeholder="Share details, ask a question, or explain your tips..."
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  rows={6}
                  maxLength={10000}
                  className="mt-1 resize-y text-sm"
                  required
                />
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="pinned"
                    checked={pinned}
                    onChange={(event) => setPinned(event.target.checked)}
                    className="size-4 rounded border-input accent-primary focus:ring-primary"
                  />
                  <label htmlFor="pinned" className="cursor-pointer text-sm font-medium">
                    Pin this announcement to top
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saveMutation.isPending} className="gap-2">
                  {saveMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                  {editingPost ? "Update Post" : isAdmin ? "Publish Post" : "Submit for Review"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Your Community Profile</DialogTitle>
              <DialogDescription>
                Customize how your name and avatar appear to others.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                profileMutation.mutate();
              }}
              className="space-y-4 pt-2"
            >
              <div>
                <label
                  htmlFor="community-display-name"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Display Name
                </label>
                <Input
                  id="community-display-name"
                  value={profileName}
                  onChange={(event) => setProfileName(event.target.value)}
                  placeholder="e.g. Spencer"
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <label
                  htmlFor="community-avatar-url"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Avatar Image URL
                </label>
                <Input
                  id="community-avatar-url"
                  value={profileAvatar}
                  onChange={(event) => setProfileAvatar(event.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Paste a direct link to any image, or leave blank to show your initials.
                </p>
              </div>

              {profileAvatar && (
                <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
                  <img
                    src={profileAvatar}
                    alt="Profile preview"
                    width={48}
                    height={48}
                    className="size-12 rounded-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                  <span className="text-xs text-muted-foreground">Preview</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setProfileOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={profileMutation.isPending}>
                  {profileMutation.isPending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                  Save Profile
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}

function CommentsThread({
  postId,
  currentUserId,
  isAdmin,
  currentUser,
}: {
  postId: string;
  currentUserId?: string;
  isAdmin: boolean;
  currentUser: { name: string; avatar: string };
}) {
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState("");

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ["community-comments", postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as CommentItem[];
    },
  });

  const commentAuthorIds = useMemo(() => comments.map((comment) => comment.user_id), [comments]);
  const adminCommentAuthorIds = useCommunityAdminIds(commentAuthorIds);

  const commentMutation = useMutation({
    mutationFn: async () => {
      if (!currentUserId) throw new Error("Please sign in to reply");
      const { error } = await supabase.from("community_comments").insert({
        post_id: postId,
        user_id: currentUserId,
        author_name: currentUser.name || "Member",
        author_avatar: currentUser.avatar || null,
        body: commentText.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setCommentText("");
      queryClient.invalidateQueries({ queryKey: ["community-comments", postId] });
      queryClient.invalidateQueries({ queryKey: ["community-post-stats"] });
      toast.success("Reply posted!");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to post comment");
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("community_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community-comments", postId] });
      queryClient.invalidateQueries({ queryKey: ["community-post-stats"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not delete reply"),
  });

  return (
    <div className="mt-2 space-y-3">
      {isLoading ? (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3 animate-spin" /> Loading replies...
        </div>
      ) : comments.length === 0 ? (
        <p className="text-xs italic text-muted-foreground">
          No replies yet. Start the conversation below!
        </p>
      ) : (
        <div className="space-y-2.5">
          {comments.map((comment) => {
            const isOwner = currentUserId === comment.user_id;
            return (
              <div
                key={comment.id}
                className="flex items-start gap-2.5 rounded-lg bg-community-chip/35 p-3 text-xs"
              >
                {comment.author_avatar ? (
                  <img
                    src={comment.author_avatar}
                    alt={comment.author_name}
                    width={32}
                    height={32}
                    loading="lazy"
                    className="size-8 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-community-chip font-bold text-community-foreground">
                    {(comment.author_name || "M").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-community-foreground">
                      {comment.author_name}
                    </span>
                    {adminCommentAuthorIds.has(comment.user_id) && <AdminBadge />}
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelativeDate(comment.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-community-foreground/80">
                    {comment.body}
                  </p>
                </div>
                {(isAdmin || isOwner) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete reply by ${comment.author_name}`}
                    className="size-6 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteCommentMutation.mutate(comment.id)}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (commentText.trim()) commentMutation.mutate();
        }}
        className="space-y-2 pt-1"
      >
        <Textarea
          placeholder="Write a reply..."
          value={commentText}
          onChange={(event) => setCommentText(event.target.value)}
          rows={3}
          maxLength={5000}
          className="resize-y text-sm"
          required
        />
        <Button
          type="submit"
          size="sm"
          className="gap-1.5"
          disabled={commentMutation.isPending || !commentText.trim()}
        >
          {commentMutation.isPending ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Send className="size-3" />
          )}
          Post Reply
        </Button>
      </form>
    </div>
  );
}
