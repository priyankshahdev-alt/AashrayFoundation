# Ashray for Life Foundation — website

Vite + React site for Ashray for Life Foundation (AFLF), with a
database-backed content layer and admin API on Neon.

## Stack

- **Frontend:** React 18, React Router 6, Vite 5
- **Database:** Neon Postgres
- **Images:** Cloudinary (`ashray` folder), signed direct uploads
- **API:** Vercel serverless functions (source in `server/`, adapter in `api/`)

## Structure

```
api/
  index.js             single Vercel function (rewrites to /api/index)
client/
  index.html           Vite entry
  vite.config.js       Vite config (proxy /api → localhost:8787)
  public/              documents + robots.txt (images live in Cloudinary)
  src/                 React app
    components/        Navbar, Footer, Partners, Hero, Gallery, …
    pages/             Home, About, Programs, Gallery, Donate, …
    data/              legacy static data (superseded by the CMS)
    lib/               API client + content hooks
server/
  api/
    _lib/              db, auth, storage, http helpers
    content/           public content API
    admin/             authenticated CMS API
    forms/             public form submissions
  db/                  schema, seed data, seed script
  dev.mjs              local API server
scripts/
  dev.mjs              runs client + server together
legacy/                old static files, kept for reference
```

## Local development

```bash
npm install
npm run dev          # client + API together
```

- Site → http://localhost:5173
- API → http://localhost:8787

Other commands:

```bash
npm run dev:client   # Vite only
npm run dev:api      # API only
npm run build        # → client/dist
npm run db:schema    # apply server/db/schema.sql
npm run db:seed      # seed the website content
npm run media:migrate # compress + upload client/public images to Cloudinary
```

One `package.json` and one `node_modules` at the root cover both the client and
the server.

### Google Sheets sync

Volunteer applications can also be appended to the `AFLF - Contact Us` Google
Sheet. Paste [`docs/google-sheets-volunteer.gs`](./docs/google-sheets-volunteer.gs)
into the sheet's Apps Script editor, deploy it as a Web App, then set
`GOOGLE_SHEET_WEB_APP_URL` and `GOOGLE_SHEET_SHARED_SECRET` locally and in
Vercel. Full steps: [`docs/google-sheets-volunteer-setup.md`](./docs/google-sheets-volunteer-setup.md).

## CMS

Data model, API reference, upload flow and deployment notes:
[`ADMIN-SETUP.md`](./ADMIN-SETUP.md).

Status: **complete** — Neon database, Cloudinary images, API, redesigned
Content Studio admin (version history, live preview, activity feed) and the
CMS-driven public site are all in place. Admin: `ashray@admin.com` / `ashray123`.
