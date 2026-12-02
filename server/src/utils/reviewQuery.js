// Shared SELECT for reviews. The first "?" is the id of the person viewing
// (0 when logged out) so we can tell if they already liked the review.
const REVIEW_SELECT = `
  SELECT r.id, r.title_id, r.rating, r.body, r.has_spoilers, r.created_at,
         u.id AS user_id, u.username, u.display_name, u.avatar_url,
         t.title, t.year, t.poster_url,
         (SELECT COUNT(*) FROM likes l WHERE l.review_id = r.id) AS like_count,
         (SELECT COUNT(*) FROM comments c WHERE c.review_id = r.id) AS comment_count,
         EXISTS (
           SELECT 1 FROM likes l WHERE l.review_id = r.id AND l.user_id = ?
         ) AS liked_by_me
  FROM reviews r
  JOIN users u ON u.id = r.user_id
  JOIN titles t ON t.id = r.title_id
  WHERE u.status = 'active'
`;

module.exports = { REVIEW_SELECT };
