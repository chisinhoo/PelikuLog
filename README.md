# 🎬 PelikuLog

**A diary for the films and series you watch.** Log what you've seen, rate and review it, keep a watchlist, make lists, and follow other viewers to see what they're watching.

**Live site: [pelikulog.vercel.app](https://pelikulog.vercel.app)**

PelikuLog is a web development class project, inspired by Letterboxd and made for Filipino viewers: Taglish reviews welcome, with Pinoy films in the catalog next to Hollywood and K-dramas.

---

## Try it

Make your own account with **Sign up** (email or Google), or log in as one of the demo members:

| Username | Password | Personality |
|---|---|---|
| `bea` | `Bea@pelikulog` | Cries at every Pixar movie |
| `enzo` | `Enzo@pelikulog` | Gamer, rates everything like a boss fight |
| `carlo` | `Carlo@pelikulog` | Strict film student |
| `kyle` | `Kyle@pelikulog` | Horror fan |
| `mika` | `Mika@pelikulog` | 3AM series binger |

The other demo members are `alex`, `denise`, `gab`, `jasmine` and `paolo`, each with the password `Name@pelikulog` (for example `Alex@pelikulog`).

> The live backend runs on a free plan that sleeps after 15 minutes without visitors, so the first page can take about a minute to load. After that it's fast.

---

## Features

### For everyone
- **Home:** Featured of the Day, popular and top-rated films and series, and recent reviews
- **Browse and search:** filter by genre, year, rating and type, sort by popularity, rating or date, and ready-made lists like Popular, Top rated, Hidden gems and Pinoy picks. The search box suggests titles as you type and remembers your recent searches.
- **Title pages:** backdrop, poster, overview, cast, crew, details, PelikuLog and TMDB ratings, and member reviews
- **Lists:** featured lists by PelikuLog and lists made by members
- **Community:** 4 featured members and every member, most followed first
- **Works on phones:** every member page adapts to small screens

### For members
- **Accounts:** sign up with email or **Google**, Remember me, Forgot password by email, change your password, and pick your own @username
- **Diary:** log a title as Plan to watch, Watching or Completed, with half-star ratings and the date you watched it
- **Reviews:** one review per title, with spoiler warnings, likes and comments
- **Profile:** picture (cropped in the browser), bio, top 5 favorite films and series (drag to reorder), and tabs for Activity, Diary, Films, Series, Likes, Reviews, Watchlist, Lists and Network
- **Lists:** public or private, drag to reorder, invite collaborators, and like, save and comment on lists
- **Social:** follow people, and an Activity feed of what you and the people you follow log, rate, review, like, favorite and comment on
- **Reports:** report a review or a list comment

### For the admin
- **Dashboard:** totals for members, titles, reviews, logs and reports
- **Users:** search, suspend, delete, and rank the 4 featured members on Community
- **Titles:** add, edit, delete, and import from TMDB
- **Reviews, comments and reports:** review reports and remove content
- **PelikuLog lists:** make recommendation lists and rank the 3 featured ones

---

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React (Vite), Tailwind CSS v4, React Router, Axios |
| Backend | Node.js, Express |
| Database | MySQL (TiDB Cloud online) |
| Login | bcrypt password hashing, JSON Web Tokens, Google Identity Services |
| Email | EmailJS (password reset emails) |
| Film data | The Movie Database (TMDB) API |
| Hosting | Vercel (frontend), Render (backend), TiDB Cloud Starter (database) |

---

## Run it on your computer

You need **Node.js 18 or newer**, **MySQL 8** and a free **TMDB API key** ([themoviedb.org](https://www.themoviedb.org/settings/api)).

**1. Get the code**
```bash
git clone https://github.com/chisinhoo/PelikuLog.git
cd PelikuLog
```

**2. Make the database:** in MySQL Workbench, run `database/schema.sql`. It makes the `pelikulog_db` database and all its tables.

**3. Start the backend**
```bash
cd server
npm install
copy .env.example .env
npm run dev
```
Fill in `server/.env` (see the settings below). The API runs at `http://localhost:5000`.

**4. Start the frontend** (in a second terminal)
```bash
cd client
npm install
copy .env.example .env
npm run dev
```
The site runs at `http://localhost:5173`.

**5. Make an admin:** sign up on the site, then in MySQL:
```sql
UPDATE pelikulog_db.users SET role = 'admin' WHERE username = 'your_username';
```

**6. Optional demo data:** from the `server` folder:
```bash
node src/scripts/addFilipinoFilms.js   # adds popular Filipino films from TMDB
node src/scripts/seedDemo.js           # adds the 10 demo members and their activity
node src/scripts/seedDemo.js --reset   # removes the demo members again
```

### Settings

`server/.env`

| Name | What it is |
|---|---|
| `PORT` | The API's port, `5000` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Your MySQL connection (`DB_PORT` is `3306` for MySQL, `4000` for TiDB) |
| `DB_SSL` | `true` for TiDB Cloud, `false` on your computer |
| `JWT_SECRET` | Any long random text, used to sign login tokens |
| `TMDB_API_KEY` | Your TMDB API key |
| `GOOGLE_CLIENT_ID` | The OAuth client ID from Google Cloud Console (for Google sign-in) |
| `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | From your EmailJS account (for password reset emails) |
| `CLIENT_URL` | The site's address, `http://localhost:5173` (used in reset emails and to allow requests) |

`client/.env`

| Name | What it is |
|---|---|
| `VITE_GOOGLE_CLIENT_ID` | The same Google OAuth client ID |
| `VITE_API_URL` | Online only: the backend address ending in `/api`. Leave it empty on your computer. |

Google sign-in and password reset emails are optional. Everything else works without them.

---

## Folder structure

```
PelikuLog/
├── database/
│   └── schema.sql          All the tables
├── server/                 Express API
│   └── src/
│       ├── app.js          Starts the server
│       ├── config/         Database connection
│       ├── middleware/     Login checks
│       ├── routes/         auth, titles, diary, reviews, lists, users, members, admin, ...
│       ├── utils/          TMDB, emails, activity
│       └── scripts/        Filipino films import and demo data
└── client/                 React app
    └── src/
        ├── pages/          One file per page (and admin/ for the admin pages)
        ├── components/     Reusable parts: navbar, poster cards, modals, tabs, ...
        ├── context/        The logged-in user and likes
        ├── services/       The API connection
        └── utils/          Small helpers
```

---

## Credits

Film and series data and images come from [The Movie Database (TMDB)](https://www.themoviedb.org).

<img src="client/public/tmdb-logo.svg" alt="TMDB" height="14">

This product uses the TMDB API but is not endorsed or certified by TMDB.

Made by [chisinhoo](https://github.com/chisinhoo) for a web development class, 2026.
