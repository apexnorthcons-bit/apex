import { useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { useAuth } from "../../context/AuthContext";
import useProjectPosts from "../../hooks/useProjectPosts";
import {
  createProjectPost, deleteProjectPost, addReply, removeReply,
} from "../../firebase/projectPosts";
import PhotoUpload from "../photos/PhotoUpload";
import PostPhotos from "./PostPhotos";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "../ui/alert-dialog";
import { MessagesSquare, Trash2, X } from "lucide-react";

const initials = (name = "") =>
  name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

const relTime = (ms) => {
  if (!ms) return "just now";
  const diff = Math.floor((Date.now() - ms) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const absTime = (ms) =>
  ms
    ? new Date(ms).toLocaleString(undefined, {
        month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
      })
    : "";

const postMs = (p) => (p.createdAt?.seconds ? p.createdAt.seconds * 1000 : Date.now());
const replyMs = (r) => (r.createdAt ? Date.parse(r.createdAt) : Date.now());

// ─── one reply row ───────────────────────────────────────

const Reply = ({ reply, canDelete, onDelete }) => (
  <div className="flex gap-2">
    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
      {initials(reply.authorName)}
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-xs">
        <span className="font-medium text-foreground">{reply.authorName}</span>{" "}
        <span className="text-muted-foreground" title={absTime(replyMs(reply))}>
          · {relTime(replyMs(reply))}
        </span>
      </p>
      <p className="whitespace-pre-wrap text-sm text-foreground">{reply.text}</p>
    </div>
    {canDelete && (
      <button
        onClick={onDelete}
        className="shrink-0 text-muted-foreground hover:text-destructive"
        aria-label="Delete reply"
      >
        <X size={12} />
      </button>
    )}
  </div>
);

// ─── main ────────────────────────────────────────────────

const ProjectFeed = ({ projectId, canPost }) => {
  const { user, userDoc } = useAuth();
  const orgId = userDoc?.orgId;
  const { posts, loading, refetch } = useProjectPosts(projectId);

  const author = useMemo(
    () => ({ uid: user.uid, name: userDoc?.name, displayName: user.displayName, email: user.email }),
    [user, userDoc],
  );

  const [text, setText] = useState("");
  const [draftPhotos, setDraftPhotos] = useState([]);
  const [posting, setPosting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);
  const draftId = useMemo(() => uuidv4(), []);

  const canSubmit = (text.trim() || draftPhotos.length > 0) && !posting;

  const handlePost = async () => {
    setPosting(true);
    try {
      await createProjectPost({ projectId, orgId, author, text, photos: draftPhotos });
      setText("");
      setDraftPhotos([]);
      refetch();
    } catch (err) {
      console.error("[ProjectFeed] post failed:", err.message);
    } finally {
      setPosting(false);
    }
  };

  const handleReply = async (postId) => {
    const body = (replyDrafts[postId] || "").trim();
    if (!body) return;
    setReplyDrafts((d) => ({ ...d, [postId]: "" }));
    try {
      await addReply(postId, author, body);
      refetch();
    } catch (err) {
      console.error("[ProjectFeed] reply failed:", err.message);
    }
  };

  const handleDeletePost = async () => {
    const post = confirmDelete;
    setConfirmDelete(null);
    if (!post) return;
    try {
      await deleteProjectPost(post);
      refetch();
    } catch (err) {
      console.error("[ProjectFeed] delete failed:", err.message);
    }
  };

  const handleDeleteReply = async (post, replyId) => {
    try {
      await removeReply(post, replyId);
      refetch();
    } catch (err) {
      console.error("[ProjectFeed] delete reply failed:", err.message);
    }
  };

  return (
    <div className="max-w-2xl space-y-4">
      {/* Composer */}
      {canPost ? (
        <div className="rounded-xl border border-border bg-card p-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            placeholder="Share an update on this project…"
            className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />

          {draftPhotos.length > 0 && (
            <div className="mt-2 grid grid-cols-4 gap-2">
              {draftPhotos.map((p, i) => (
                <div key={p.path || i} className="relative overflow-hidden rounded-md bg-muted">
                  <img src={p.url} alt={p.name || "Photo"} className="aspect-square w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setDraftPhotos((prev) => prev.filter((x) => x !== p))}
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white"
                    aria-label="Remove photo"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between">
            <PhotoUpload
              folder="posts"
              id={draftId}
              label="Photos"
              onUploaded={(uploaded) => setDraftPhotos((prev) => [...prev, ...uploaded])}
            />
            <Button size="sm" disabled={!canSubmit} onClick={handlePost}>
              {posting ? "Posting…" : "Post"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only project members can post updates.
        </p>
      )}

      {/* Feed */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading updates…</p>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <MessagesSquare size={20} className="text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">No updates yet</p>
          <p className="text-sm text-muted-foreground">
            {canPost ? "Be the first to post progress." : "Check back for progress from the team."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => {
            const replies = [...(post.replies || [])].sort((a, b) => replyMs(a) - replyMs(b));
            return (
              <article key={post.id} className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials(post.authorName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{post.authorName}</p>
                    <p className="text-xs text-muted-foreground">
                      {relTime(postMs(post))} · {absTime(postMs(post))}
                    </p>
                  </div>
                  {post.authorId === user.uid && (
                    <button
                      onClick={() => setConfirmDelete(post)}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="Delete update"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                {post.text && (
                  <p className="mt-2.5 whitespace-pre-wrap text-sm text-foreground">{post.text}</p>
                )}

                {post.photos?.length > 0 && (
                  <div className="mt-2.5">
                    <PostPhotos photos={post.photos} />
                  </div>
                )}

                {(replies.length > 0 || canPost) && (
                  <div className="mt-3 space-y-2.5 border-t border-border pt-3">
                    {replies.map((r) => (
                      <Reply
                        key={r.id}
                        reply={r}
                        canDelete={r.authorId === user.uid || post.authorId === user.uid}
                        onDelete={() => handleDeleteReply(post, r.id)}
                      />
                    ))}

                    {canPost && (
                      <div className="flex gap-2">
                        <Input
                          value={replyDrafts[post.id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((d) => ({ ...d, [post.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleReply(post.id);
                            }
                          }}
                          placeholder="Write a reply…"
                          className="h-8"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!(replyDrafts[post.id] || "").trim()}
                          onClick={() => handleReply(post.id)}
                        >
                          Reply
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this update?</AlertDialogTitle>
            <AlertDialogDescription>
              The update, its replies and photos will be removed. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeletePost}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProjectFeed;
