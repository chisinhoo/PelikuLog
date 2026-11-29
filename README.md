# PelikuLog

A web-based film and series diary and review platform. Log what you watch, keep a watchlist, rate and review titles, make lists, follow other viewers, and moderate everything from an admin dashboard.

## Tech stack

- Frontend: React (Vite) + Tailwind CSS + Axios + React Router
- Backend: Node.js + Express.js + Nodemon
- Database: MySQL
- Auth: bcrypt password hashing + JSON Web Tokens (JWT)
- Catalog data: sample titles plus optional import from the TMDB API

## Features

- Accounts: create account, log in, log out, member and admin roles
- Catalog: home page, browse with search, genre, decade, rating, type and sort filters
- Diary and watchlist: log a title with status (plan to watch, watching, completed, dropped), rating and watch date
- Reviews: write, edit and delete one review per title, with spoiler warnings
- Social: likes, comments, reports, follows, profiles and an activity feed
- Lists: create, edit, reorder and delete public or private lists
- Admin: dashboard totals, manage users (suspend, delete), titles (add, edit, delete, import from TMDB), reviews and reports

## How to run

1. Create the database: run `database/schema.sql` then `database/seed.sql` in MySQL Workbench.
2. Backend:
   ```
   cd server
   npm install
   copy .env.example .env   (then put your MySQL password in .env)
   npm run dev
   ```
   The API runs at http://localhost:5000
3. Frontend (second terminal):
   ```
   cd client
   npm install
   npm run dev
   ```
   The site runs at http://localhost:5173
4. Create an account, then make it an admin in MySQL:
   ```sql
   UPDATE users SET role = 'admin' WHERE username = 'your_username';
   ```

## Folder structure

```
PelikuLog/
  database/   schema.sql, seed.sql
  server/     Express API (src/config, src/middleware, src/routes, src/utils)
  client/     React app (src/components, src/pages, src/context, src/services)
```

This product uses the TMDB API but is not endorsed or certified by TMDB.