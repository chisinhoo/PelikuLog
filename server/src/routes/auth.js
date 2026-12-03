const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const router = express.Router();
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { sendResetEmail } = require("../utils/mail");

// remember: true keeps you logged in for 30 days, otherwise 1 day
function createToken(user, remember = false) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: remember ? "30d" : "1d" }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    display_name: user.display_name,
    avatar_url: user.avatar_url || null,
    role: user.role
  };
}

// Turns an email like "maria.santos@gmail.com" into a free username like "mariasantos" (or "mariasantos482")
async function freeUsername(email) {
  let base = email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24);
  if (base.length < 3) base = `user${base}`;

  let username = base;
  for (let tries = 0; tries < 10; tries++) {
    const [taken] = await db.query("SELECT id FROM users WHERE username = ?", [username]);
    if (taken.length === 0) return username;
    username = `${base}${Math.floor(100 + Math.random() * 900)}`;
  }

  return `${base}${Date.now()}`;
}

// POST: Create an account
router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (
      typeof username !== "string" ||
      !/^[a-zA-Z0-9_]{3,30}$/.test(username) ||
      typeof email !== "string" ||
      !email.includes("@") ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Use a 3-30 character username (letters, numbers, _), a valid email and a password of at least 8 characters."
      });
    }

    const [existing] = await db.query(
      "SELECT id FROM users WHERE username = ? OR email = ?",
      [username, email.toLowerCase()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "That username or email is already taken."
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `INSERT INTO users (username, email, password_hash, display_name)
       VALUES (?, ?, ?, ?)`,
      [username, email.toLowerCase(), passwordHash, username]
    );

    const user = {
      id: result.insertId,
      username,
      display_name: username,
      role: "user"
    };

    res.status(201).json({ token: createToken(user, true), user });
  } catch (error) {
    console.error("Error registering:", error);
    res.status(500).json({ message: "Failed to create account" });
  }
});

// POST: Log in
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Enter your email and password." });
    }

    const [users] = await db.query(
      "SELECT * FROM users WHERE email = ?",
      [String(email).toLowerCase()]
    );

    const user = users[0];
    const passwordOk = user && await bcrypt.compare(password, user.password_hash);

    if (!passwordOk) {
      return res.status(401).json({ message: "Wrong email or password." });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended." });
    }

    res.json({ token: createToken(user, req.body.remember === true), user: publicUser(user) });
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ message: "Failed to log in" });
  }
});

// POST: Log in (or sign up) with Google. Body: { credential } from Google's button.
// Google checks the credential; we only ever get the person's name, email and picture.
router.post("/google", async (req, res) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      return res.status(500).json({ message: "Add GOOGLE_CLIENT_ID to server/.env first." });
    }

    const credential = encodeURIComponent(String(req.body.credential || ""));
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`);
    const google = response.ok ? await response.json() : null;

    // The credential must be for our app, and the email must be confirmed by Google
    if (!google || google.aud !== clientId || String(google.email_verified) !== "true") {
      return res.status(401).json({ message: "Google sign-in failed. Please try again." });
    }

    const email = google.email.toLowerCase();
    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    let user = users[0];

    // From the Log in page, an unknown Gmail is told to sign up first
    if (!user && req.body.mode === "login") {
      return res.status(404).json({ message: "No account with this Gmail yet. Sign up first." });
    }

    // No account with this email yet: make one. Its password is random, since this person
    // logs in with Google (they can set a password later with Forgot password).
    if (!user) {
      const username = await freeUsername(email);
      const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);

      const [result] = await db.query(
        `INSERT INTO users (username, email, password_hash, display_name, avatar_url)
         VALUES (?, ?, ?, ?, ?)`,
        [username, email, passwordHash, String(google.name || username).slice(0, 80), google.picture || null]
      );

      const [created] = await db.query("SELECT * FROM users WHERE id = ?", [result.insertId]);
      user = created[0];
    }

    // An account with no picture yet takes the Google picture
    if (!user.avatar_url && google.picture) {
      await db.query("UPDATE users SET avatar_url = ? WHERE id = ?", [google.picture, user.id]);
      user.avatar_url = google.picture;
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended." });
    }

    res.json({ token: createToken(user, req.body.remember === true), user: publicUser(user) });
  } catch (error) {
    console.error("Error signing in with Google:", error);
    res.status(500).json({ message: "Failed to sign in with Google" });
  }
});

// Only a SHA-256 hash of a reset link is saved, so the links can't be read from the database
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// POST: Email a link to reset a forgotten password. Body: { email }
// It always gives the same answer, so nobody can use it to check who has an account.
router.post("/forgot", async (req, res) => {
  const answer = { message: "If that email has a PelikuLog account, we sent it a link to reset the password. The link works for 1 hour." };

  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const [users] = await db.query(
      "SELECT id, display_name, username FROM users WHERE email = ? AND status = 'active'",
      [email]
    );

    if (users.length === 0) {
      return res.json(answer);
    }

    const user = users[0];
    const token = crypto.randomBytes(32).toString("hex");

    // Older unused links stop working when a new one is sent
    await db.query("DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL", [user.id]);
    await db.query(
      "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))",
      [user.id, hashToken(token)]
    );

    const link = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${token}`;
    const name = user.display_name || user.username;

    await sendResetEmail({ to: email, name, link });

    res.json(answer);
  } catch (error) {
    console.error("Error sending reset email:", error);
    res.status(500).json({ message: "Unable to send the email right now. Please try again later." });
  }
});

// POST: Set a new password with a reset link. Body: { token, password }
router.post("/reset", async (req, res) => {
  try {
    const password = String(req.body.password || "");

    if (password.length < 8) {
      return res.status(400).json({ message: "Your new password must be at least 8 characters." });
    }

    const [resets] = await db.query(
      `SELECT id, user_id FROM password_resets
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()`,
      [hashToken(String(req.body.token || ""))]
    );

    if (resets.length === 0) {
      return res.status(400).json({ message: "This link has expired or was already used. Ask for a new one." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, resets[0].user_id]);
    await db.query("UPDATE password_resets SET used_at = NOW() WHERE id = ?", [resets[0].id]);

    res.json({ message: "Your password was changed. You can log in now." });
  } catch (error) {
    console.error("Error resetting password:", error);
    res.status(500).json({ message: "Failed to reset the password" });
  }
});

// GET: The logged-in user
router.get("/me", requireAuth, async (req, res) => {
  try {
    const [users] = await db.query(
      "SELECT id, username, display_name, avatar_url, role FROM users WHERE id = ?",
      [req.user.id]
    );

    res.json(publicUser(users[0]));
  } catch (error) {
    console.error("Error loading user:", error);
    res.status(500).json({ message: "Failed to load user" });
  }
});

module.exports = router;
