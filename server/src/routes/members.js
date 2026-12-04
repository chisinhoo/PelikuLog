const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { optionalAuth } = require("../middleware/auth");

const PAGE_SIZE = 10;

// Every active member (never admins, never you) with the numbers shown on Community:
// films and series watched (logged or reviewed), reviews, logs, public lists, liked titles and followers
const MEMBER_SELECT = `
  SELECT u.id, u.username, u.display_name, u.avatar_url,
    (SELECT COUNT(*) FROM titles t WHERE t.type = 'film' AND (
       EXISTS (SELECT 1 FROM diary_entries d WHERE d.title_id = t.id AND d.user_id = u.id AND d.status <> 'plan')
       OR EXISTS (SELECT 1 FROM reviews r WHERE r.title_id = t.id AND r.user_id = u.id)
    )) AS films,
    (SELECT COUNT(*) FROM titles t WHERE t.type = 'series' AND (
       EXISTS (SELECT 1 FROM diary_entries d WHERE d.title_id = t.id AND d.user_id = u.id AND d.status <> 'plan')
       OR EXISTS (SELECT 1 FROM reviews r WHERE r.title_id = t.id AND r.user_id = u.id)
    )) AS series,
    (SELECT COUNT(*) FROM reviews r WHERE r.user_id = u.id) AS reviews,
    (SELECT COUNT(*) FROM diary_entries d WHERE d.user_id = u.id AND d.status <> 'plan') AS logs,
    (SELECT COUNT(*) FROM lists l WHERE l.user_id = u.id AND l.is_public = 1) AS lists,
    (SELECT COUNT(*) FROM title_likes tl WHERE tl.user_id = u.id) AS likes,
    (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS followers,
    EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = u.id) AS is_following
  FROM users u
  WHERE u.role = 'user' AND u.status = 'active' AND u.id <> ?
`;

// MySQL sends the counts as numbers or strings depending on the setup, so make them numbers
function tidy(member) {
  return {
    ...member,
    films: Number(member.films),
    series: Number(member.series),
    reviews: Number(member.reviews),
    logs: Number(member.logs),
    lists: Number(member.lists),
    likes: Number(member.likes),
    followers: Number(member.followers),
    is_following: Boolean(member.is_following)
  };
}

// GET: The members the admin featured (up to 4), each with their 5 favorite films and 5 favorite series
router.get("/featured", optionalAuth, async (req, res) => {
  try {
    const viewerId = req.user ? req.user.id : 0;
    const [rows] = await db.query(
      `${MEMBER_SELECT} AND u.is_featured = 1 ORDER BY u.featured_rank IS NULL, u.featured_rank LIMIT 4`,
      [viewerId, 0] // 0: nobody is left out, so featured members see their own card too
    );
    const members = rows.map((row) => ({ ...tidy(row), is_me: row.id === viewerId }));

    if (members.length === 0) {
      return res.json([]);
    }

    const [favoriteRows] = await db.query(
      `SELECT f.user_id, f.kind, f.position, t.id, t.title, t.year, t.poster_url
       FROM favorites f
       JOIN titles t ON t.id = f.title_id
       WHERE f.user_id IN (?)`,
      [members.map((member) => member.id)]
    );

    members.forEach((member) => {
      member.favorites = { film: [null, null, null, null, null], series: [null, null, null, null, null] };
    });

    favoriteRows.forEach((row) => {
      const member = members.find((m) => m.id === row.user_id);
      member.favorites[row.kind][row.position - 1] = row;
    });

    res.json(members);
  } catch (error) {
    console.error("Error loading featured members:", error);
    res.status(500).json({ message: "Failed to load featured members" });
  }
});

// GET: All members, the most followed first, 10 at a time (?page=0, 1, 2...)
router.get("/", optionalAuth, async (req, res) => {
  try {
    const viewerId = req.user ? req.user.id : 0;
    const page = Math.max(0, Number(req.query.page) || 0);

    // Ask for one extra to know if there's another page
    const [rows] = await db.query(
      `${MEMBER_SELECT} ORDER BY followers DESC, u.created_at ASC, u.id LIMIT ? OFFSET ?`,
      [viewerId, viewerId, PAGE_SIZE + 1, page * PAGE_SIZE]
    );

    res.json({ items: rows.slice(0, PAGE_SIZE).map(tidy), has_more: rows.length > PAGE_SIZE });
  } catch (error) {
    console.error("Error loading members:", error);
    res.status(500).json({ message: "Failed to load members" });
  }
});

module.exports = router;
