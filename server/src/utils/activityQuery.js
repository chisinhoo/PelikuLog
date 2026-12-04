// How many activities one page shows
const PAGE_SIZE = 20;

// Everything people did, as one list, newest first, one page at a time.
// "who" picks the people: "= ?" for one person, or "IN (SELECT ...)" for the people someone follows.
function activitySql(who, page) {
  const offset = (page - 1) * PAGE_SIZE;

  return `
    SELECT 'review' AS kind, r.id, r.created_at, r.rating, NULL AS status,
           u.username, u.display_name, u.avatar_url,
           t.id AS title_id, t.title, t.poster_url,
           NULL AS list_id, NULL AS list_name, NULL AS other_username, NULL AS other_name
    FROM reviews r
    JOIN users u ON u.id = r.user_id
    JOIN titles t ON t.id = r.title_id
    WHERE r.user_id ${who}

    UNION ALL

    SELECT 'log', d.id, d.updated_at, d.rating, d.status,
           u.username, u.display_name, u.avatar_url,
           t.id, t.title, t.poster_url, NULL, NULL, NULL, NULL
    FROM diary_entries d
    JOIN users u ON u.id = d.user_id
    JOIN titles t ON t.id = d.title_id
    WHERE d.user_id ${who}

    UNION ALL

    SELECT 'like', tl.title_id, tl.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           t.id, t.title, t.poster_url, NULL, NULL, NULL, NULL
    FROM title_likes tl
    JOIN users u ON u.id = tl.user_id
    JOIN titles t ON t.id = tl.title_id
    WHERE tl.user_id ${who}

    UNION ALL

    SELECT 'list', l.id, l.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           NULL, NULL, NULL, l.id, l.name, NULL, NULL
    FROM lists l
    JOIN users u ON u.id = l.user_id
    WHERE l.is_public = 1 AND l.user_id ${who}

    UNION ALL

    SELECT CASE WHEN EXISTS (
             SELECT 1 FROM follows earlier
             WHERE earlier.follower_id = f.following_id AND earlier.following_id = f.follower_id
               AND earlier.created_at < f.created_at
           ) THEN 'followback' ELSE 'follow' END,
           f.following_id, f.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           NULL, NULL, NULL, NULL, NULL, other.username, other.display_name
    FROM follows f
    JOIN users u ON u.id = f.follower_id
    JOIN users other ON other.id = f.following_id
    WHERE f.follower_id ${who}

    UNION ALL

    -- Comments the people wrote, and comments others left on their reviews
    -- (other_username is the review's author)
    SELECT 'comment', c.id, c.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           t.id, t.title, t.poster_url, NULL, NULL, author.username, author.display_name
    FROM comments c
    JOIN users u ON u.id = c.user_id
    JOIN reviews rv ON rv.id = c.review_id
    JOIN users author ON author.id = rv.user_id
    JOIN titles t ON t.id = rv.title_id
    WHERE c.user_id ${who} OR (rv.user_id ${who} AND c.user_id <> rv.user_id)

    UNION ALL

    -- Favorites picked (older ones have no date and don't show)
    SELECT 'favorite', fv.title_id, fv.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           t.id, t.title, t.poster_url, NULL, NULL, NULL, NULL
    FROM favorites fv
    JOIN users u ON u.id = fv.user_id
    JOIN titles t ON t.id = fv.title_id
    WHERE fv.created_at IS NOT NULL AND fv.user_id ${who}

    UNION ALL

    -- Comments on someone's list (other_username is the list's owner)
    SELECT 'listcomment', lc.id, lc.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           NULL, NULL, NULL, l.id, l.name, owner.username, owner.display_name
    FROM list_comments lc
    JOIN users u ON u.id = lc.user_id
    JOIN lists l ON l.id = lc.list_id
    JOIN users owner ON owner.id = l.user_id
    WHERE l.is_public = 1 AND lc.user_id ${who}

    UNION ALL

    -- Liked lists
    SELECT 'listlike', ll.list_id, ll.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           NULL, NULL, NULL, l.id, l.name, owner.username, owner.display_name
    FROM list_likes ll
    JOIN users u ON u.id = ll.user_id
    JOIN lists l ON l.id = ll.list_id
    JOIN users owner ON owner.id = l.user_id
    WHERE l.is_public = 1 AND ll.user_id ${who}

    UNION ALL

    -- Liked reviews (other_username is the review's author)
    SELECT 'reviewlike', lk.review_id, lk.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           t.id, t.title, t.poster_url, NULL, NULL, author.username, author.display_name
    FROM likes lk
    JOIN users u ON u.id = lk.user_id
    JOIN reviews rv ON rv.id = lk.review_id
    JOIN users author ON author.id = rv.user_id
    JOIN titles t ON t.id = rv.title_id
    WHERE lk.user_id ${who}

    UNION ALL

    -- Joining PelikuLog (members only)
    SELECT 'joined', u.id, u.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           NULL, NULL, NULL, NULL, NULL, NULL, NULL
    FROM users u
    WHERE u.role = 'user' AND u.id ${who}

    ORDER BY created_at DESC
    LIMIT ${PAGE_SIZE + 1} OFFSET ${offset}
  `;
}

// The query and its values for one page: every ? gets the same value (a user id).
// Use it like this: db.query(...activityQuery("= ?", userId, req.query.page))
function activityQuery(who, value, page) {
  const pageNumber = Math.max(1, Math.floor(Number(page) || 1));
  const sql = activitySql(who, pageNumber);
  const count = sql.split("?").length - 1;
  return [sql, Array(count).fill(value)];
}

// Turns the rows into one page: 20 to show, and whether there are more after them
function activityPage(rows) {
  return { items: rows.slice(0, PAGE_SIZE), has_more: rows.length > PAGE_SIZE };
}

module.exports = { activityQuery, activityPage };
