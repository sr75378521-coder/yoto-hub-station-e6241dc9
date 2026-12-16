import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  MessagesSquare,
  Pin,
  Plus,
  Trash2,
  Edit3,
  Heart,
  Loader2,
  Clock,
  Send,
  User,
  ShieldCheck,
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

export const Route = createFileRoute("/_authenticated/news")({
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

function CommunityPage() {
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState("");

  // Profile modal state
  const [profileName, setProfileName] = useState("");
  const [profileAvatar, setProfileAvatar] = useState("");

  // 1. Get current user
  const { data: user } = useQuery({
    queryKey: ["current-user-auth"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });

  // 2. Fetch posts (approved + user's own pending)
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["community-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("news_posts")
        .select("*")
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as unknown as PostItem[];
    },
  });
  const adminUserIds = useAdminUserIds(posts.map((post) => post.author_id));

  // 3. Save post mutation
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
        const initialStatus = isAdmin ? "approved" : "pending";
        const { error } = await (supabase.from("news_posts") as any).insert({
          title: title.trim(),
          body: body.trim(),
          pinned: isAdmin ? pinned : false,
          status: initialStatus,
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
    onError: (err: any) => {
      setError(err.message || "Failed to save post");
    },
  });

  // 4. Delete post mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("news_posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["community-posts"] });
      toast.success("Post removed");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not delete post"),
  });

  // 5. Update user profile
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
    onError: (err: any) => {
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

  const handleEdit = (post: PostItem) => {
    setEditingPost(post);
    setTitle(post.title);
    setBody(post.body);
    setPinned(post.pinned);
    setDialogOpen(true);
  };

  const currentDisplayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";
  const currentAvatar = user?.user_metadata?.avatar_url || "";

  return (
    <AppShell title="Community">
      <div className="community-space mx-auto max-w-6xl space-y-7">
        <section
          className="rounded-xl bg-community-banner px-5 py-7 text-community-banner-foreground sm:px-8 sm:py-9"
          aria-labelledby="community-heading"
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-community-banner-foreground/10">
                <Heart className="size-8" fill="currentColor" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em]">
                  Made for Yoto families
                </p>
                <h2 id="community-heading" className="text-3xl font-bold sm:text-4xl">
                  Our community
                </h2>
              </div>
            </div>
            <Button
              onClick={() => {
                resetForm();
                setDialogOpen(true);
              }}
              className="gap-2 rounded-lg bg-card text-foreground shadow-none hover:bg-card/90"
            >
              <Plus className="size-4" /> New Post
            </Button>
          </div>
        </section>

        <section className="space-y-2 px-1">
          <h3 className="text-lg font-bold">Little ideas. Big adventures.</h3>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Ask a question, share a favourite card, or show us your latest creation. This is your
            space to connect with other Yoto families.
          </p>
        </section>

        <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            {currentAvatar ? (
              <img
                src={currentAvatar}
                alt={currentDisplayName}
                className="size-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-community-banner text-community-banner-foreground text-sm font-bold">
                {currentDisplayName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold">{currentDisplayName}</span>
                {isAdmin && (
                  <Badge variant="secondary" className="shrink-0 gap-1 text-xs">
                    <ShieldCheck className="size-3" /> Admin
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Glad you’re here. Make yourself at home!
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 rounded-lg"
            onClick={() => {
              setProfileName(currentDisplayName);
              setProfileAvatar(currentAvatar);
              setProfileOpen(true);
            }}
          >
            <User className="size-4" /> Edit Profile
          </Button>
        </div>

        <div className="flex flex-col gap-2 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-xl font-bold">Latest discussions</h3>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0" /> New posts are reviewed by a moderator.
          </p>
        </div>

        {/* Posts List */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="mt-3 text-sm">Loading community posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <MessagesSquare className="mx-auto size-12 text-muted-foreground/40" />
            <h3 className="mt-4 text-lg font-semibold">No discussions yet</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
              Be the first to share a question, idea, or favorite card combination!
            </p>
            <Button
              onClick={() => {
                resetForm();
                setDialogOpen(true);
              }}
              className="mt-6 gap-2"
            >
              <Plus className="size-4" /> Start First Discussion
            </Button>
          </div>
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => {
              const isOwner = user?.id === post.author_id;
              const isPending = post.status === "pending";

              return (
                <article
                  key={post.id}
                  className={`relative min-w-0 rounded-xl border bg-card p-5 transition-shadow hover:shadow-sm ${
                    post.pinned ? "border-community-banner" : "border-border/50"
                  }`}
                >
                  <button
                    type="button"
                    aria-label={`View discussion: ${post.title}`}
                    aria-haspopup="dialog"
                    onClick={() => setSelectedPost(post)}
                    className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  />
                  <div className="relative z-10 pointer-events-none">
                    {/* Status / Pinned Badges */}
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {/* Author Avatar */}
                        {post.author_avatar ? (
                          <img
                            src={post.author_avatar}
                            alt={post.author_name}
                            className="size-9 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-community-banner text-community-banner-foreground text-xs font-semibold">
                            {(post.author_name || "M").slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold">{post.author_name}</span>
                            {adminUserIds.includes(post.author_id) && (
                              <Badge variant="secondary" className="gap-1 px-1.5 py-0 text-[10px]">
                                <ShieldCheck className="size-3" /> Admin
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="size-3" />
                            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isPending && (
                          <Badge
                            variant="outline"
                            className="border-border bg-muted text-muted-foreground gap-1 text-xs"
                          >
                            <Clock className="size-3" /> Pending Review
                          </Badge>
                        )}
                        {post.pinned && (
                          <Badge variant="secondary" className="gap-1 text-xs">
                            <Pin className="size-3 text-primary" /> Pinned
                          </Badge>
                        )}
                        {(isAdmin || isOwner) && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="pointer-events-auto relative z-10 size-7"
                              aria-label="Edit post"
                              onClick={() => handleEdit(post)}
                            >
                              <Edit3 className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Delete post"
                              className="pointer-events-auto relative z-10 size-7 text-destructive hover:bg-destructive/10"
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
                    </div>

                    {/* Post Title & Content */}
                    <h3 className="break-words text-xl font-bold leading-snug text-foreground">
                      {post.title}
                    </h3>
                    <div className="mt-3 line-clamp-5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/80">
                      {post.body}
                    </div>

                    <div className="mt-4 border-t border-border/60 pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="pointer-events-auto relative z-10 gap-2 px-2 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => setSelectedPost(post)}
                      >
                        <MessagesSquare className="size-3.5" /> View discussion
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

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
                          className="size-11 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-community-banner text-sm font-semibold text-community-banner-foreground">
                          {(selectedPost.author_name || "M").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{selectedPost.author_name}</span>
                          {adminUserIds.includes(selectedPost.author_id) && (
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <ShieldCheck className="size-3" /> Admin
                            </Badge>
                          )}
                          {selectedPost.pinned && (
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <Pin className="size-3" /> Pinned
                            </Badge>
                          )}
                          {selectedPost.status === "pending" && (
                            <Badge variant="outline" className="gap-1 text-xs">
                              <Clock className="size-3" /> Pending Review
                            </Badge>
                          )}
                        </div>
                        <DialogDescription>
                          {formatDistanceToNow(new Date(selectedPost.created_at), {
                            addSuffix: true,
                          })}
                        </DialogDescription>
                      </div>
                    </div>
                    {(isAdmin || user?.id === selectedPost.author_id) && (
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Edit post"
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
                          aria-label="Delete post"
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

                <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">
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

        {/* Create / Edit Post Dialog */}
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
              onSubmit={(e) => {
                e.preventDefault();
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
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Title
                </label>
                <Input
                  placeholder="e.g., Favorite bedtime stories with Spark Studio?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={160}
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Your Message
                </label>
                <Textarea
                  placeholder="Share details, ask a question, or explain your tips..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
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
                    onChange={(e) => setPinned(e.target.checked)}
                    className="size-4 rounded border-input accent-primary focus:ring-primary"
                  />
                  <label htmlFor="pinned" className="text-sm font-medium cursor-pointer">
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

        {/* Profile Dialog */}
        <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Your Community Profile</DialogTitle>
              <DialogDescription>
                Customize how your name and avatar appear to others.
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                profileMutation.mutate();
              }}
              className="space-y-4 pt-2"
            >
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Display Name
                </label>
                <Input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="e.g. Spencer"
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Avatar Image URL
                </label>
                <Input
                  value={profileAvatar}
                  onChange={(e) => setProfileAvatar(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Paste a direct link to any image, or leave blank to show your initials.
                </p>
              </div>

              {profileAvatar && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border">
                  <img
                    src={profileAvatar}
                    alt="Preview"
                    className="size-12 rounded-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = "none";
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
                  {profileMutation.isPending && <Loader2 className="size-4 animate-spin mr-1.5" />}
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

function useAdminUserIds(userIds: string[]) {
  const uniqueIds = [...new Set(userIds)].sort();
  const query = useQuery({
    queryKey: ["community-admin-user-ids", uniqueIds],
    enabled: uniqueIds.length > 0,
    queryFn: async () => {
      const results = await Promise.all(
        uniqueIds.map(async (userId) => {
          const { data, error } = await supabase.rpc("has_role", {
            _user_id: userId,
            _role: "admin",
          });
          if (error) throw error;
          return data ? userId : null;
        }),
      );
      return results.filter((userId): userId is string => userId !== null);
    },
  });

  useEffect(() => {
    if (query.error) toast.error("Could not load admin badges for community members");
  }, [query.error]);

  return query.data ?? [];
}

// ---------------------------------------------------------------------------
// Comments Thread Component
// ---------------------------------------------------------------------------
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
      return (data || []) as unknown as CommentItem[];
    },
  });
  const adminUserIds = useAdminUserIds(comments.map((comment) => comment.user_id));

  const commentMutation = useMutation({
    mutationFn: async () => {
      if (!currentUserId) throw new Error("Please sign in to reply");
      const { error } = await (supabase.from("community_comments") as any).insert({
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
      toast.success("Reply posted!");
    },
    onError: (err: any) => {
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
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not delete reply"),
  });

  return (
    <div className="mt-3 space-y-3 pt-2">
      {isLoading ? (
        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Loader2 className="size-3 animate-spin" /> Loading replies...
        </div>
      ) : comments.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">
          No replies yet. Start the conversation below!
        </p>
      ) : (
        <div className="space-y-2.5">
          {comments.map((c) => {
            const isOwner = currentUserId === c.user_id;
            const isCommentAdmin = adminUserIds.includes(c.user_id);
            return (
              <div
                key={c.id}
                className="flex items-start gap-2.5 rounded-xl bg-card/80 border p-3 text-xs"
              >
                {c.author_avatar ? (
                  <img
                    src={c.author_avatar}
                    alt={c.author_name}
                    className="size-7 rounded-full object-cover border"
                  />
                ) : (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                    {(c.author_name || "M").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-foreground">{c.author_name}</span>
                      {isCommentAdmin && (
                        <Badge variant="secondary" className="gap-1 px-1 py-0 text-[9px]">
                          <ShieldCheck className="size-2.5" /> Admin
                        </Badge>
                      )}
                    </div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground whitespace-pre-wrap">{c.body}</p>
                </div>
                {(isAdmin || isOwner) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-muted-foreground hover:text-destructive"
                    aria-label="Delete reply"
                    onClick={() => deleteCommentMutation.mutate(c.id)}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reply input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (commentText.trim()) commentMutation.mutate();
        }}
        className="space-y-2 pt-1"
      >
        <Textarea
          placeholder="Write a reply..."
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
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
