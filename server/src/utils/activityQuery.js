// Everything people did, as one list, newest first.
// "who" picks the people: "= ?" for one person, or "IN (SELECT ...)" for the people someone follows.
// Each of the 5 parts needs the same value, so pass it 5 times.
function activitySql(who) {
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

    SELECT 'follow', f.following_id, f.created_at, NULL, NULL,
           u.username, u.display_name, u.avatar_url,
           NULL, NULL, NULL, NULL, NULL, other.username, other.display_name
    FROM follows f
    JOIN users u ON u.id = f.follower_id
    JOIN users other ON other.id = f.following_id
    WHERE f.follower_id ${who}

    ORDER BY created_at DESC
    LIMIT 40
  `;
}

module.exports = { activitySql };
