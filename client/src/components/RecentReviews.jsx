import { useEffect, useState } from "react";
import api from "../services/api";
import ReviewItem from "./ReviewItem";

// The latest r// The 6 latest reviews from everyone, in two columns (home page)eviews from everyone, in two columns (home page)
export default function RecentReviews() {
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    api.get("/reviews/recent", { params: { limit: 6 } })
      .then((response) => setReviews(response.data))
      .catch(console.error);
  }, []);

  if (reviews.length === 0) {
    return <p className="text-sm text-muted">No reviews yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
      {reviews.map((review) => (
        <ReviewItem key={review.id} review={review} showTitle />
      ))}
    </div>
  );
}
