const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const router = express.Router();
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");

function createToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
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

    res.status(201).json({ token: createToken(user), user });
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

    res.json({ token: createToken(user), user: publicUser(user) });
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

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended." });
    }

    res.json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    console.error("Error signing in with Google:", error);
    res.status(500).json({ message: "Failed to sign in with Google" });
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
