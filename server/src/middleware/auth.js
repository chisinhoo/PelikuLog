const jwt = require("jsonwebtoken");
const db = require("../config/db");

// Reads "Bearer <token>" from the Authorization header
function getToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

// Use on routes that need a logged-in user
async function requireAuth(req, res, next) {
  const token = getToken(req);

  if (!token) {
    return res.status(401).json({ message: "Please log in first." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await db.query(
      "SELECT id, username, role, status FROM users WHERE id = ?",
      [payload.id]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: "Account not found." });
    }

    if (users[0].status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended." });
    }

    req.user = users[0];
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Your session has expired. Please log in again."
    });
  }
}

// Use on public routes that show extra info when logged in
function optionalAuth(req, res, next) {
  const token = getToken(req);
  req.user = null;

  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      req.user = null;
    }
  }

  next();
}

// Use after requireAuth on admin-only routes
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admins only." });
  }

  next();
}

// Use after requireAuth on member features (diary, reviews, likes, comments,
// reports, lists and follows). Admins are supervisors, so they can't use them.
function blockAdmin(req, res, next) {
  if (req.user && req.user.role === "admin") {
    return res.status(403).json({ message: "Admin accounts can only use the admin pages." });
  }

  next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin, blockAdmin };

