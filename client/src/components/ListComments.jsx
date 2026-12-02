import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import ConfirmModal from "./ConfirmModal";
import Toast from "./Toast";
import { timeAgo } from "../utils/format";

// The comments under a list. Members write one at the top; the author of a comment
// and the list's owner (ownerId) can delete it.
export default function ListComments({ listId, ownerId }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);

  async function loadComments() {
    const response = await api.get(`/lists/${listId}/comments`);
    setComments(response.data);
  }

  useEffect(() => {
    loadComments().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!body.trim()) return;

    try {
      setPosting(true);
      await api.post(`/lists/${listId}/comments`, { body });
      setBody("");
      await loadComments();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to post your comment."), error: true });
    } finally {
      setPosting(false);
    }
  }

  // Runs after "Delete" is clicked in the pop-up
  async function confirmDelete() {
    try {
      await api.delete(`/lists/comments/${deleting.id}`);
      setDeleting(null);
      setToast({ text: "The comment was deleted." });
      await loadComments();
    } catch (err) {
      setDeleting(null);
      setToast({ text: errorMessage(err, "Unable to delete the comment."), error: true });
    }
  }

  return (
    <section className="mt-14 max-w-3xl">
      <h2 className="section-title">
        Comments <span className="ml-1 text-base font-normal text-muted">{comments.length}</span>
      </h2>

      {user ? (
        <form onSubmit={handleSubmit} className="mt-4 flex gap-3">
          <Avatar name={user.display_name || user.username} src={user.avatar_url} size="h-9 w-9 text-sm" />
          <div className="flex-1">
            <textarea
              rows="2"
              maxLength={500}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Say something about this list"
              className="input"
            />
            <div className="mt-2 flex justify-end">
              <button type="submit" disabled={posting || !body.trim()} className="btn-primary">
                {posting ? "Posting..." : "Post comment"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted">
          <Link to="/login" className="link">Log in</Link> to comment.
        </p>
      )}

      <div className="mt-6">
        {comments.length === 0 && <p className="text-sm text-muted">No comments yet.</p>}

        {comments.map((comment) => (
          <article key={comment.id} className="flex gap-3 border-b border-line py-4">
            <Avatar name={comment.display_name || comment.username} src={comment.avatar_url} size="h-9 w-9 text-sm" />
            <div className="flex-1 text-sm">
              <p>
                <Link to={`/u/${comment.username}`} className="font-semibold hover:underline">
                  {comment.display_name || comment.username}
                </Link>
                <span className="ml-2 text-xs text-muted">{timeAgo(comment.created_at)}</span>
              </p>
              <p className="mt-1 whitespace-pre-line leading-6">{comment.body}</p>
            </div>
            {user && (user.id === comment.user_id || user.id === ownerId) && (
              <button type="button" onClick={() => setDeleting(comment)} className="self-start text-xs text-muted hover:text-danger">
                Delete
              </button>
            )}
          </article>
        ))}
      </div>

      {deleting && (
        <ConfirmModal
          title="Delete this comment?"
          message="The comment will be removed from the list."
          confirmText="Delete"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </section>
  );
}
