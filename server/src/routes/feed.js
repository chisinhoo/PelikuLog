const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { activityQuery, activityPage } = require("../utils/activityQuery");

// GET: What the people I follow did lately (logs, reviews, likes, lists and follows)
router.get("/", requireAuth, async (req, res) => {
  try {
    const following = "IN (SELECT following_id FROM follows WHERE follower_id = ?)";
    const [activity] = await db.query(...activityQuery(following, req.user.id, req.query.page));

    res.json(activityPage(activity));
  } catch (error) {
    console.error("Error loading feed:", error);
    res.status(500).json({ message: "Failed to load activity" });
  }
});

module.exports = router;
