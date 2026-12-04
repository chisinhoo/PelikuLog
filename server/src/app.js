require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

// The site that may use this API: CLIENT_URL (the Vercel address online), and localhost while you work
app.use(cors({
  origin: [process.env.CLIENT_URL, "http://localhost:5173"].filter(Boolean)
}));

// 1mb so a profile picture fits in the request
app.use(express.json({ limit: "1mb" }));

// Always send fresh data: the browser must not keep old copies of API answers
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ message: "PelikuLog API is running" });
});

// Routes (each Part of the tutorial adds one line here)
app.use("/api/auth", require("./routes/auth"));
app.use("/api/titles", require("./routes/titles"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/diary", require("./routes/diary"));
app.use("/api/reviews", require("./routes/reviews"));
app.use("/api/reviews", require("./routes/interactions"));
app.use("/api/lists", require("./routes/lists"));
app.use("/api/users", require("./routes/users"));
app.use("/api/feed", require("./routes/feed"));
app.use("/api/likes", require("./routes/likes"));
app.use("/api/members", require("./routes/members"));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
