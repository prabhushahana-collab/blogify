# Blogify — Share Your Stories, Inspire the World

A full-stack editorial blogging platform built with **React**, **Tailwind CSS**, **React Router**, **Axios**, **Node.js**, **Express**, **Mongoose (MongoDB)**, **JWT**, and **bcrypt**.

## Features

- **Editorial Front Page**: Lead featured essay, secondary curated grid, latest articles feed, most-read stories, trending topics, category directory, search bar, and newsletter signup.
- **Authentication & Role-Based Access**: Registration (`Author` or `Reader`), login, logout, bcrypt password hashing, JWT authentication with `HttpOnly; Secure; SameSite=None; Partitioned` session cookies and in-memory Bearer tokens, plus a secure one-time first-run Admin Claim flow.
- **Full Blog CRUD & Rich Writing Studio**: Formatting toolbar (bold, italic, headings, lists, pull quotes, inline code, links, images), cover photography selector, live XSS-safe preview mode, draft saving, publishing, editing, and deletion confirmation dialogs.
- **Interactive Threaded Comments**: Add comments, reply to comments, inline edit own comments, delete own comments, and admin moderation.
- **Discovery & Profiles**: Full-text search, category filtering across 8 editorial desks, tag filtering, sorting (`newest`, `oldest`, `popular`), server-side pagination, and public author profile pages.
- **Personal & Admin Dashboards**: Real database metrics for published articles, drafts, views, comments received, user role management, featured curation, and content moderation.

## Architecture & Project Structure

```text
├── server.ts                  # Express server mounting REST APIs + Vite / dist
├── server/
│   ├── config/seedData.ts     # Initial editorial articles seeded on first boot
│   ├── middleware/auth.ts     # JWT verification, RBAC, and CSRF origin checks
│   ├── models/                # Mongoose schemas (User, Post, Comment, Newsletter)
│   ├── routes/                # REST endpoints (/auth, /posts, /comments, /users, /admin, /newsletter)
│   ├── services/store.ts      # Dual-mode DB store (MongoDB via Mongoose + persistent local fallback)
│   └── utils/security.ts      # bcrypt, JWT, input sanitization, URL validation
├── src/
│   ├── components/            # EditorialImage, PostCard, RichContent, CommentSection, BlogEditorForm, ConfirmModal
│   ├── context/AuthContext.tsx
│   ├── layouts/MainLayout.tsx
│   ├── pages/                 # All 12 pages (Home, Login, Register, Explore, Post, Create, Edit, Dashboard, Author, Admin, Search, Categories)
│   ├── services/api.ts        # Axios API client
│   └── types/blog.ts
├── .env.example
└── package.json
```

## Local Installation

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your environment variables:
   ```bash
   cp .env.example .env
   ```
3. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser.
   - If `MONGODB_URI` is provided, Blogify connects directly to MongoDB via Mongoose.
   - If `MONGODB_URI` is left blank, Blogify runs with a persistent local JSON database at `data/blogify-db.json` so all features work immediately.

## Production Deployment (GitHub + Render + MongoDB Atlas)

### 1. MongoDB Atlas Setup
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (`0.0.0.0/0` or Render outbound IPs).
3. Copy your SRV connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/blogify?retryWrites=true&w=majority`).

### 2. Deploy on Render
1. Push this repository to GitHub.
2. Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repo.
3. Configure build and start commands:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `NODE_ENV=production npx tsx server.ts`
4. Configure Environment Variables in the Render dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-64-char-random-secret>`
   - `APP_URL=https://<your-render-service>.onrender.com`
   - Optional: `ADMIN_EMAIL` and `ADMIN_PASSWORD` (or claim the admin account once via `/admin` right after first deploy).
