import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import ConfirmModal from "./ConfirmModal";
import Toast from "./Toast";
import LoadMore from "./LoadMore";
import { timeAgo } from "../utils/format";

const REASONS = ["Unmarked spoiler", "Off-topic review", "Harassment", "Spam"];

// Like, comment and report buttons under a review.
// Deleting a comment asks first in our pop-up, and messages show as notifications.
export default function ReviewActions({ review }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [liked, setLiked] = useState(Boolean(review.liked_by_me));
  const [likeCount, setLikeCount] = useState(Number(review.like_count));
  const [commentCount, setCommentCount] = useState(Number(review.comment_count));

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentLimit, setCommentLimit] = useState(5); // comments shown before "Load more"
  const [newComment, setNewComment] = useState("");

  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [toast, setToast] = useState(null);
  const [deletingComment, setDeletingComment] = useState(null);

  function requireLogin() {
    if (!user) {
      navigate("/login");
      return false;
    }
    return true;
  }

  async function handleLike() {
    if (!requireLogin()) return;

    try {
      const response = await api.post(`/reviews/${review.id}/like`);
      setLiked(response.data.liked);
      setLikeCount(response.data.like_count);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to like this review."), error: true });
    }
  }

  async function loadComments() {
    const response = await api.get(`/reviews/${review.id}/comments`);
    setComments(response.data);
    setCommentCount(response.data.length);
  }

  async function toggleComments() {
    if (!showComments) {
      await loadComments();
    }
    setShowComments(!showComments);
  }

  async function handleComment(event) {
    event.preventDefault();
    if (!requireLogin() || !newComment.trim()) return;

    try {
      await api.post(`/reviews/${review.id}/comments`, { body: newComment });
      setNewComment("");
      await loadComments();
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to post your comment."), error: true });
    }
  }

  // Runs after "Delete" is clicked in the pop-up
  async function confirmDeleteComment() {
    try {
      await api.delete(`/reviews/comments/${deletingComment}`);
      setDeletingComment(null);
      setToast({ text: "Your comment was deleted." });
      await loadComments();
    } catch (err) {
      setDeletingComment(null);
      setToast({ text: errorMessage(err, "Unable to delete the comment."), error: true });
    }
  }

  async function handleReport(event) {
    event.preventDefault();

    try {
      const response = await api.post(`/reviews/${review.id}/report`, { reason });
      setToast({ text: response.data.message });
      setShowReport(false);
    } catch (err) {
      setToast({ text: errorMessage(err, "Unable to send the report."), error: true });
    }
  }

  return (
    <div className="mt-3">
      <div className="flex items-center gap-5 text-xs text-muted">
        <button
          type="button"
          onClick={handleLike}
          className={`flex items-center gap-1 hover:text-snow ${liked ? "text-garnet-hover" : ""}`}
          aria-label="Like"
        >
          <Icon name="heart" size={14} filled={liked} /> {likeCount}
        </button>

        <button type="button" onClick={toggleComments} className="flex items-center gap-1 hover:text-snow" aria-label="Comments">
          <Icon name="comment" size={14} /> {commentCount}
        </button>

        {/* No Report button on your own review */}
        {!(user && user.id === review.user_id) && (
          <button type="button" onClick={() => requireLogin() && setShowReport(!showReport)} className="hover:text-snow">
            Report
          </button>
        )}
      </div>

      {showReport && (
        <form onSubmit={handleReport} className="mt-3 flex items-center gap-2">
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="input w-56 py-1">
            {REASONS.map((item) => <option key={item}>{item}</option>)}
          </select>
          <button type="submit" className="btn-secondary py-1">Send report</button>
        </form>
      )}

      {showComments && (
        <div className="mt-4 space-y-3">
          {comments.slice(0, commentLimit).map((comment) => (
            <div key={comment.id} className="text-sm">
              <Link to={`/u/${comment.username}`} className="font-semibold hover:underline">
                {comment.username}
              </Link>{" "}
              <span className="text-xs text-muted">{timeAgo(comment.created_at)}</span>
              <p className="text-muted">{comment.body}</p>
              {user && (user.id === comment.user_id || user.role === "admin") && (
                <button type="button" onClick={() => setDeletingComment(comment.id)} className="text-xs text-danger">
                  Delete
                </button>
              )}
            </div>
          ))}

          {comments.length > commentLimit && <LoadMore onClick={() => setCommentLimit(commentLimit + 5)} />}

          <p className="text-sm text-muted">Add your thoughts to the conversation.</p>
          <form onSubmit={handleComment} className="flex gap-3">
            <input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment"
              maxLength={500}
              className="input"
            />
            <button type="submit" className="btn-secondary whitespace-nowrap">Post comment</button>
          </form>
        </div>
      )}

      {deletingComment && (
        <ConfirmModal
          title="Delete this comment?"
          message="Your comment will be removed from this review."
          onConfirm={confirmDeleteComment}
          onClose={() => setDeletingComment(null)}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
