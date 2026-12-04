const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { requireAuth, optionalAuth, blockAdmin } = require("../middleware/auth");

// Checks the list form and returns clean values or an error message
function cleanList(body) {
  const { name, description, is_public, title_ids } = body;

  if (typeof name !== "string" || !name.trim()) {
    return { error: "Give your list a name." };
  }

  if (!Array.isArray(title_ids)) {
    return { error: "Titles must be a list." };
  }

  return {
    data: {
      name: name.trim(),
      description: description ? String(description).trim() : null,
      is_public: is_public === false ? 0 : 1,
      titleIds: [...new Set(title_ids.map(Number))].filter((id) => id > 0)
    }
  };
}

// Saves the titles of a list in the order they were added
async function saveItems(listId, titleIds) {
  await db.query("DELETE FROM list_items WHERE list_id = ?", [listId]);

  if (titleIds.length > 0) {
    const rows = titleIds.map((titleId, index) => [listId, titleId, index]);

    await db.query(
      "INSERT INTO list_items (list_id, title_id, position) VALUES ?",
      [rows]
    );
  }
}

// How many lists one page of the Lists page shows
const LISTS_PAGE = 20;

// GET: Public lists. Add ?user=username for one person's lists,
// ?shared=username for lists they collaborate on, or ?saved=username for lists they saved.
router.get("/", optionalAuth, async (req, res) => {
  try {
    const viewerId = req.user ? req.user.id : 0;
    let sql = `
      SELECT l.id, l.name, l.description, l.is_public, l.is_featured, l.featured_rank, l.created_at,
        u.username, u.display_name, u.avatar_url, u.role AS owner_role,
        (SELECT COUNT(*) FROM list_items li WHERE li.list_id = l.id) AS item_count,
        (SELECT COUNT(*) FROM list_likes ll WHERE ll.list_id = l.id) AS like_count,
        (SELECT COUNT(*) FROM list_comments lc WHERE lc.list_id = l.id) AS comment_count,
        (SELECT GROUP_CONCAT(t.poster_url ORDER BY li.position SEPARATOR '|')
           FROM list_items li JOIN titles t ON t.id = li.title_id
           WHERE li.list_id = l.id) AS posters
      FROM lists l
      JOIN users u ON u.id = l.user_id
      WHERE (l.is_public = 1 OR l.user_id = ?
        OR l.id IN (SELECT list_id FROM list_collaborators WHERE user_id = ? AND status = 'accepted'))
    `;
    const params = [viewerId, viewerId];

    if (req.query.user) {
      sql += " AND u.username = ?";
      params.push(req.query.user);
    }

    // ?shared=username: lists the person collaborates on
    if (req.query.shared) {
      sql += ` AND l.id IN (SELECT c.list_id FROM list_collaborators c
        JOIN users cu ON cu.id = c.user_id WHERE cu.username = ? AND c.status = 'accepted')`;
      params.push(req.query.shared);
    }

    // ?saved=username: lists the person saved
    if (req.query.saved) {
      sql += ` AND l.id IN (SELECT s.list_id FROM list_saves s
        JOIN users su ON su.id = s.user_id WHERE su.username = ?)`;
      params.push(req.query.saved);
    }

    // ?featured=1: the featured PelikuLog lists
    if (req.query.featured) {
      sql += " AND l.is_featured = 1 AND l.is_public = 1 AND u.role = 'admin'";
    }

    // ?members=1: lists posted by members (not PelikuLog)
    if (req.query.members) {
      sql += " AND u.role = 'user'";
    }

    // Featured lists in the admin's order; everything else newest first
    sql += req.query.featured ? " ORDER BY l.featured_rank IS NULL, l.featured_rank" : " ORDER BY l.created_at DESC";

    // ?page=N: one page of 20 lists
    const page = req.query.page ? Math.max(1, Math.floor(Number(req.query.page) || 1)) : null;

    if (page) {
      sql += ` LIMIT ${LISTS_PAGE + 1} OFFSET ${(page - 1) * LISTS_PAGE}`;
    }

    const [lists] = await db.query(sql, params);

    // Turn "url1|url2|url3" into an array of the first 5 posters
    const result = lists.map((list) => ({
      ...list,
      posters: list.posters ? list.posters.split("|").slice(0, 5) : []
    }));

    res.json(page ? { items: result.slice(0, LISTS_PAGE), has_more: result.length > LISTS_PAGE } : result);
  } catch (error) {
    console.error("Error loading lists:", error);
    res.status(500).json({ message: "Failed to load lists" });
  }
});

// GET: Lists I was invited to and haven't answered yet
router.get("/invites", requireAuth, async (req, res) => {
  try {
    const [invites] = await db.query(
      `SELECT l.id, l.name, c.created_at, u.username, u.display_name, u.avatar_url
       FROM list_collaborators c
       JOIN lists l ON l.id = c.list_id
       JOIN users u ON u.id = l.user_id
       WHERE c.user_id = ? AND c.status = 'pending'
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json(invites);
  } catch (error) {
    console.error("Error loading invites:", error);
    res.status(500).json({ message: "Failed to load invites" });
  }
});

// POST: Answer an invite. { accept: true } joins the list, { accept: false } declines it.
router.post("/:id/invite", requireAuth, blockAdmin, async (req, res) => {
  try {
    const listId = Number(req.params.id);
    const accept = req.body.accept === true;

    const [result] = await db.query(
      accept
        ? "UPDATE list_collaborators SET status = 'accepted' WHERE list_id = ? AND user_id = ? AND status = 'pending'"
        : "DELETE FROM list_collaborators WHERE list_id = ? AND user_id = ? AND status = 'pending'",
      [listId, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Invite not found." });
    }

    res.json({ message: accept ? "You joined the list. Find it under Lists, Shared with you." : "Invite declined." });
  } catch (error) {
    console.error("Error answering invite:", error);
    res.status(500).json({ message: "Failed to answer the invite" });
  }
});

// GET: One list with its titles
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const [lists] = await db.query(
      `SELECT l.*, u.username, u.display_name, u.avatar_url, u.role AS owner_role FROM lists l
       JOIN users u ON u.id = l.user_id
       WHERE l.id = ?`,
      [Number(req.params.id)]
    );

    const list = lists[0];
    const viewerId = req.user ? req.user.id : 0;
    const isOwner = Boolean(list) && viewerId === list.user_id;

    // Friends who accepted an invite can see and edit the list too
    const [joined] = list
      ? await db.query(
          "SELECT 1 FROM list_collaborators WHERE list_id = ? AND user_id = ? AND status = 'accepted'",
          [list.id, viewerId]
        )
      : [[]];
    const isCollaborator = joined.length > 0;

    if (!list || (!list.is_public && !isOwner && !isCollaborator)) {
      return res.status(404).json({ message: "List not found." });
    }

    const [items] = await db.query(
      `SELECT t.id, t.title, t.year, t.type, t.genres, t.poster_url
       FROM list_items li
       JOIN titles t ON t.id = li.title_id
       WHERE li.list_id = ?
       ORDER BY li.position`,
      [list.id]
    );

    // How many people like the list, and whether the viewer is one of them
    const [[likes]] = await db.query(
      `SELECT COUNT(*) AS like_count, COALESCE(SUM(user_id = ?), 0) AS liked
       FROM list_likes WHERE list_id = ?`,
      [req.user ? req.user.id : 0, list.id]
    );

    const [[save]] = await db.query(
      "SELECT EXISTS (SELECT 1 FROM list_saves WHERE list_id = ? AND user_id = ?) AS saved",
      [list.id, req.user ? req.user.id : 0]
    );

    // Friends invited to the list ("pending") or already adding titles ("accepted")
    const [collaborators] = await db.query(
      `SELECT u.username, u.display_name, u.avatar_url, c.status
       FROM list_collaborators c
       JOIN users u ON u.id = c.user_id
       WHERE c.list_id = ?
       ORDER BY c.created_at`,
      [list.id]
    );

    res.json({
      ...list,
      items,
      collaborators,
      is_owner: isOwner,
      can_edit: isOwner || isCollaborator,
      like_count: Number(likes.like_count),
      liked: Number(likes.liked) > 0,
      saved: Boolean(save.saved)
    });
  } catch (error) {
    console.error("Error loading list:", error);
    res.status(500).json({ message: "Failed to load list" });
  }
});

// POST: Create a list
router.post("/", requireAuth, async (req, res) => {
  try {
    const { error, data } = cleanList(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      "INSERT INTO lists (user_id, name, description, is_public) VALUES (?, ?, ?, ?)",
      [req.user.id, data.name, data.description, data.is_public]
    );

    await saveItems(result.insertId, data.titleIds);

    res.status(201).json({ message: "List created.", id: result.insertId });
  } catch (error) {
    console.error("Error creating list:", error);
    res.status(500).json({ message: "Failed to create list" });
  }
});

// PUT: Update my list
router.put("/:id", requireAuth, async (req, res) => {
  try {
    const listId = Number(req.params.id);
    const { error, data } = cleanList(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      `UPDATE lists SET name = ?, description = ?, is_public = ?
       WHERE id = ? AND user_id = ?`,
      [data.name, data.description, data.is_public, listId, req.user.id]
    );

    // Not the owner: a collaborator who accepted can still change the titles
    if (result.affectedRows === 0) {
      const [joined] = await db.query(
        "SELECT 1 FROM list_collaborators WHERE list_id = ? AND user_id = ? AND status = 'accepted'",
        [listId, req.user.id]
      );

      if (joined.length === 0) {
        return res.status(404).json({ message: "List not found." });
      }
    }

    await saveItems(listId, data.titleIds);

    res.json({ message: "List saved." });
  } catch (error) {
    console.error("Error updating list:", error);
    res.status(500).json({ message: "Failed to update list" });
  }
});

// DELETE: Delete my list
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM lists WHERE id = ? AND user_id = ?",
      [Number(req.params.id), req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "List not found." });
    }

    res.json({ message: "List deleted." });
  } catch (error) {
    console.error("Error deleting list:", error);
    res.status(500).json({ message: "Failed to delete list" });
  }
});

// POST: Like a list, or unlike it when you already do
router.post("/:id/like", requireAuth, blockAdmin, async (req, res) => {
  try {
    const listId = Number(req.params.id);

    const [result] = await db.query(
      "DELETE FROM list_likes WHERE user_id = ? AND list_id = ?",
      [req.user.id, listId]
    );

    if (result.affectedRows === 0) {
      await db.query("INSERT INTO list_likes (user_id, list_id) VALUES (?, ?)", [req.user.id, listId]);
    }

    const [[info]] = await db.query(
      `SELECT COUNT(*) AS like_count, COALESCE(SUM(user_id = ?), 0) AS liked
       FROM list_likes WHERE list_id = ?`,
      [req.user.id, listId]
    );

    res.json({ like_count: Number(info.like_count), liked: Number(info.liked) > 0 });
  } catch (error) {
    console.error("Error liking list:", error);
    res.status(500).json({ message: "Failed to like this list" });
  }
});

// POST: Save a list, or unsave it when you already did
router.post("/:id/save", requireAuth, blockAdmin, async (req, res) => {
  try {
    const listId = Number(req.params.id);

    const [result] = await db.query(
      "DELETE FROM list_saves WHERE user_id = ? AND list_id = ?",
      [req.user.id, listId]
    );

    if (result.affectedRows === 0) {
      await db.query("INSERT INTO list_saves (user_id, list_id) VALUES (?, ?)", [req.user.id, listId]);
    }

    res.json({ saved: result.affectedRows === 0 });
  } catch (error) {
    console.error("Error saving list:", error);
    res.status(500).json({ message: "Failed to save this list" });
  }
});

/* ---------- COLLABORATORS ---------- */

// POST: Invite a member to add titles to my list
router.post("/:id/collaborators", requireAuth, blockAdmin, async (req, res) => {
  try {
    const listId = Number(req.params.id);

    const [lists] = await db.query("SELECT id FROM lists WHERE id = ? AND user_id = ?", [listId, req.user.id]);

    if (lists.length === 0) {
      return res.status(404).json({ message: "List not found." });
    }

    const [users] = await db.query(
      "SELECT id FROM users WHERE username = ? AND role = 'user' AND status = 'active'",
      [String(req.body.username || "")]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "Member not found." });
    }

    if (users[0].id === req.user.id) {
      return res.status(400).json({ message: "This is already your list." });
    }

    await db.query(
      "INSERT IGNORE INTO list_collaborators (list_id, user_id) VALUES (?, ?)",
      [listId, users[0].id]
    );

    res.status(201).json({ message: "Invite sent." });
  } catch (error) {
    console.error("Error inviting collaborator:", error);
    res.status(500).json({ message: "Failed to send the invite" });
  }
});

// DELETE: Remove a collaborator (the list's owner), or leave a list (the collaborator)
router.delete("/:id/collaborators/:username", requireAuth, async (req, res) => {
  try {
    const [result] = await db.query(
      `DELETE c FROM list_collaborators c
       JOIN users u ON u.id = c.user_id
       JOIN lists l ON l.id = c.list_id
       WHERE c.list_id = ? AND u.username = ? AND (l.user_id = ? OR c.user_id = ?)`,
      [Number(req.params.id), req.params.username, req.user.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Collaborator not found." });
    }

    res.json({ message: "Collaborator removed." });
  } catch (error) {
    console.error("Error removing collaborator:", error);
    res.status(500).json({ message: "Failed to remove the collaborator" });
  }
});

/* ---------- COMMENTS ---------- */

// GET: Comments on a list, newest first
router.get("/:id/comments", async (req, res) => {
  try {
    const [comments] = await db.query(
      `SELECT c.id, c.body, c.created_at, u.id AS user_id, u.username, u.display_name, u.avatar_url
       FROM list_comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.list_id = ?
       ORDER BY c.created_at DESC`,
      [Number(req.params.id)]
    );

    res.json(comments);
  } catch (error) {
    console.error("Error loading list comments:", error);
    res.status(500).json({ message: "Failed to load comments" });
  }
});

// POST: Comment on a list you can see
router.post("/:id/comments", requireAuth, blockAdmin, async (req, res) => {
  try {
    const listId = Number(req.params.id);
    const body = String(req.body.body || "").trim();

    if (!body || body.length > 500) {
      return res.status(400).json({ message: "Comments must be 1 to 500 characters." });
    }

    const [lists] = await db.query(
      "SELECT id FROM lists WHERE id = ? AND (is_public = 1 OR user_id = ?)",
      [listId, req.user.id]
    );

    if (lists.length === 0) {
      return res.status(404).json({ message: "List not found." });
    }

    await db.query(
      "INSERT INTO list_comments (list_id, user_id, body) VALUES (?, ?, ?)",
      [listId, req.user.id, body]
    );

    res.status(201).json({ message: "Comment posted." });
  } catch (error) {
    console.error("Error posting list comment:", error);
    res.status(500).json({ message: "Failed to post comment" });
  }
});

// DELETE: Remove a comment (its author or the list's owner)
router.delete("/comments/:commentId", requireAuth, async (req, res) => {
  try {
    const [result] = await db.query(
      `DELETE FROM list_comments
       WHERE id = ? AND (user_id = ? OR list_id IN (SELECT id FROM lists WHERE user_id = ?))`,
      [Number(req.params.commentId), req.user.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Comment not found." });
    }

    res.json({ message: "Comment deleted." });
  } catch (error) {
    console.error("Error deleting list comment:", error);
    res.status(500).json({ message: "Failed to delete comment" });
  }
});

// The reasons a member can pick when reporting a list comment
const COMMENT_REPORT_REASONS = ["Spoiler", "Harassment", "Spam", "Off-topic"];

// POST: Report someone else's comment on a list. Body: { reason }
router.post("/comments/:commentId/report", requireAuth, blockAdmin, async (req, res) => {
  try {
    const commentId = Number(req.params.commentId);

    if (!COMMENT_REPORT_REASONS.includes(req.body.reason)) {
      return res.status(400).json({ message: "Choose a reason." });
    }

    const [comments] = await db.query("SELECT user_id FROM list_comments WHERE id = ?", [commentId]);

    if (comments.length === 0) {
      return res.status(404).json({ message: "Comment not found." });
    }

    if (comments[0].user_id === req.user.id) {
      return res.status(400).json({ message: "You can't report your own comment." });
    }

    // Reporting the same comment twice just keeps the first report
    await db.query(
      "INSERT IGNORE INTO list_comment_reports (comment_id, reporter_id, reason) VALUES (?, ?, ?)",
      [commentId, req.user.id, req.body.reason]
    );

    res.status(201).json({ message: "Thanks. An admin will look at this comment." });
  } catch (error) {
    console.error("Error reporting list comment:", error);
    res.status(500).json({ message: "Failed to report the comment" });
  }
});

module.exports = router;
