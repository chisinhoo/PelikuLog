// Ratings go from 0.5 to 5 in half-star steps
function isValidRating(value) {
  const rating = Number(value);

  return (
    Number.isFinite(rating) &&
    rating >= 0.5 &&
    rating <= 5 &&
    rating * 2 === Math.round(rating * 2)
  );
}

// Dates must look like 2025-02-16
function isValidDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

const STATUSES = ["plan", "watching", "completed", "dropped"];

module.exports = { isValidRating, isValidDate, STATUSES };
