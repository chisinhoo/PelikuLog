import { useEffect, useState } from "react";
import api from "../../services/api";

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [message, setMessage] = useState("");

  async function loadReviews() {
    const response = await api.get("/admin/reviews");
    setReviews(response.data);
  }

  useEffect(() => {
    loadReviews().catch(console.error);
  }, []);

  async function handleRemove(id) {
    if (!window.confirm("Remove this review? Its likes, comments and reports go with it.")) {
      return;
    }

    await api.delete(`/admin/reviews/${id}`);
    setMessage("Review removed.");
    await loadReviews();
  }

  return (
    <div>
      <h1 className="heading text-3xl">Reviews</h1>
      {message && <p className="mt-4 text-sm text-lavender">{message}</p>}

      <table className="admin-table mt-6">
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>Rating</th>
            <th>Review</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {reviews.map((review) => (
            <tr key={review.id}>
              <td>{review.title}</td>
              <td>@{review.username}</td>
              <td className="whitespace-nowrap">{Number(review.rating)} of 5</td>
              <td className="max-w-md">
                <p className="line-clamp-2">{review.body}</p>
              </td>
              <td>
                <button type="button" onClick={() => handleRemove(review.id)} className="font-semibold">
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
