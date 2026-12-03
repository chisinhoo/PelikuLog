import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import ConfirmModal from "./ConfirmModal";
import Toast from "./Toast";
import LoadMore from "./LoadMore";
import { timeAgo } from "../utils/format";

const MAX_LENGTH = 500;
const COUNTER_FROM = 400; // the counter only shows once a comment gets this long
const PAGE_SIZE = 10; // comments shown before "Load more"
const REPORT_REASONS = ["Spoiler", "Harassment", "Spam", "Off-topic"];

// The comments under a list, in a card as wide as the page. Members write one at the top;
// the author of a comment and the list's owner (ownerId) can delete it.
export default function ListComments({ listId, ownerId }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [reporting, setReporting] = useState(null); // the comment with the report form open
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [toast, setToast] = useState(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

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

  async function handleReport(event) {
    event.preventDefault();

    try {
      const response = await api.post(`/lists/comments/${reporting}/report`, { reason });
      setReporting(null);
      setToast({ text: response.data.message });
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to send the report."), error: true });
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
    <section className="mt-14 rounded-xl border border-line bg-surface/60 p-6">
      <h2 className="section-title">
        Comments <span className="ml-1 text-base font-normal text-muted">{comments.length}</span>
      </h2>

      {user ? (
        <form onSubmit={handleSubmit} className="mt-5 flex gap-4">
          <Avatar name={user.display_name || user.username} src={user.avatar_url} size="h-10 w-10 text-base" />
          <div className="flex-1">
            <textarea
              rows="3"
              maxLength={MAX_LENGTH}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Say something about this list"
              className="input resize-y text-base leading-7"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className={`text-xs ${body.length >= MAX_LENGTH - 20 ? "text-danger" : "text-muted"}`}>
                {body.length >= COUNTER_FROM ? `${body.length}/${MAX_LENGTH}` : ""}
              </span>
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

      <div className="mt-6 border-t border-line">
        {comments.length === 0 && <p className="pt-5 text-sm text-muted">No comments yet. Be the first.</p>}

        {comments.slice(0, limit).map((comment) => (
          <article key={comment.id} className="flex gap-4 border-b border-line py-5 last:border-0 last:pb-0">
            <Avatar
              name={comment.display_name || comment.username}
              src={user && user.id === comment.user_id ? user.avatar_url : comment.avatar_url}
              size="h-10 w-10 text-base"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                <Link to={`/u/${comment.username}`} className="font-semibold hover:underline">
                  {comment.display_name || comment.username}
                </Link>
                <span className="ml-2 text-xs text-muted">{timeAgo(comment.created_at)}</span>
              </p>
              <p className="mt-1.5 whitespace-pre-line break-words leading-7">{comment.body}</p>

              {reporting === comment.id && (
                <form onSubmit={handleReport} className="mt-3 flex items-center gap-2">
                  <select value={reason} onChange={(e) => setReason(e.target.value)} className="input w-48 py-1">
                    {REPORT_REASONS.map((item) => <option key={item}>{item}</option>)}
                  </select>
                  <button type="submit" className="btn-secondary py-1">Send report</button>
                </form>
              )}
            </div>
            <div className="flex flex-col items-end gap-1 self-start text-xs">
              {user && (user.id === comment.user_id || user.id === ownerId) && (
                <button type="button" onClick={() => setDeleting(comment)} className="text-muted hover:text-danger">
                  Delete
                </button>
              )}
              {user && user.id !== comment.user_id && (
                <button
                  type="button"
                  onClick={() => setReporting(reporting === comment.id ? null : comment.id)}
                  className="text-muted hover:text-snow"
                >
                  Report
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {comments.length > limit && <LoadMore onClick={() => setLimit(limit + PAGE_SIZE)} />}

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
