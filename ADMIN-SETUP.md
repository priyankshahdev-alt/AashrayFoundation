# Admin CMS — setup & reference

The website content now lives in **Neon Postgres** instead of inside `.jsx`
files. Images live in **Cloudinary** under the `ashray` folder. The API is a
set of **Vercel serverless functions** in `/api`.

```
Browser ──► React (Vite)  ──► /api/content/*   (public reads, cached at edge)
        └─► /admin UI     ──► /api/admin/*     (JWT cookie, CRUD)
                              /api/forms/*     (public form submissions)
                                    │
                                    ├──► Neon Postgres  (rows: text, order, URLs)
                                    └──► Cloudinary     (images, signed uploads)
```

## What exists right now

| Piece | Location |
|---|---|
| Frontend (Vite + React) | `client/` |
| Database schema (10 tables, incl. `section_versions`) | `server/db/schema.sql` |
| Seed of the current website content | `server/db/seed-data.js`, `server/db/seed.mjs` |
| Public content API | `server/api/content/[...path].js` |
| Admin API (auth, CRUD, media, settings, inbox) | `server/api/admin/[...path].js` |
| Public form ingestion | `server/api/forms/[...path].js` |
| Shared modules | `server/api/_lib/*` |
| Local API server | `server/dev.mjs` |
| Vercel function adapter | `api/index.js` |
| Legacy static files (unused) | `legacy/` |
| Env template | `.env.example` |

Seeded: **18 pages, 83 sections, 185 items, 154 Cloudinary assets**.

## Environment variables

`.env.local` is already filled in for this project and is git-ignored.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection for the app. Uses the least-privilege `ashray_app` role. |
| `MIGRATION_DATABASE_URL` | Owner connection, only used by `npm run db:schema`. Not needed on Vercel. |
| `CLOUDINARY_CLOUD_NAME` | `dtd7q0yi` |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret — server only |
| `CLOUDINARY_FOLDER` | `ashray` (all uploads go here) |
| `AUTH_SECRET` | HMAC key for admin session cookies. Rotating it logs everyone out. |
| `ADMIN_EMAIL` / `ADMIN_SEED_PASSWORD` | Bootstrap admin, read only by the seed script |
| `PUBLIC_SITE_URL` | Used for cookies/CORS (`http://localhost:5173` locally) |

> Treat `CLOUDINARY_API_SECRET`, the DB password and `AUTH_SECRET` as
> secrets. They are never sent to the browser — uploads use signed URLs.

## Commands

```bash
npm run dev           # client + API together (recommended)
npm run dev:client    # Vite only, http://localhost:5173
npm run dev:api       # API only, http://localhost:8787

npm run db:schema     # apply server/db/schema.sql (owner connection)
npm run db:seed       # seed only pages that have no sections yet
npm run db:seed -- --force        # wipe + re-seed every page
npm run db:seed -- --reset-admin  # reset admin password from .env.local

npm run smoke:render  # render every page through the CMS (API must be running)
npm run smoke:admin   # render the admin editors (API must be running)
npm run test:e2e      # real Chrome: login → edit → verify public page
```

`test:e2e` uses the system Chrome via `puppeteer-core`; set `CHROME_PATH` if it
is not at `C:\Program Files\Google\Chrome\Application\chrome.exe`.

Local URLs:

- Site: http://localhost:5173
- Admin: http://localhost:5173/admin
- API health: http://localhost:8787/api/content/site

## Admin panel

Open **http://localhost:5173/admin** and sign in with:

- **Username:** `ashray@admin.com`
- **Password:** `ashray123`

These are set in `.env.local` (`ADMIN_EMAIL` / `ADMIN_SEED_PASSWORD`) and stored as
a hash in `admin_users`. To change them later, edit `.env.local` and run
`npm run db:seed -- --reset-admin`.

The studio UI is the **Ashray Content Studio** theme — the same editorial format
as the reference admin (Playfair Display headings, DM Sans UI, character
counters, tall live preview, version history) restyled with Ashray's palette:
indigo `#2e2c8a` accent, gold `#96670a` eyebrows, paper `#f6f7fb` background
and dark `#141233` sidebar. Built with Tailwind scoped so the public website
is untouched.

| Screen | What you can do |
|---|---|
| Dashboard | Stats (published sections, Cloudinary images, last published), recent changes, pages grid, 3-step publishing guide |
| Sidebar | Grouped links: Dashboard, Activity, Brand & Global, Media library, Form inbox, then every page with its sections |
| Section editor (`/admin/pages/:pageId/sections/:sectionId`) | Sticky top bar with Published/Unsaved pill, Discard + Save & publish, tailored fields, image dropzone with Replace + progress + alt text, numbered list editor with limits, live preview (Desktop/Tablet/Mobile), **Version history** with Restore confirmation |
| Page editor (`/admin/pages/:pageId`) | Section list with thumbnails, show/hide, reorder, duplicate, remove, add section picker, page settings modal |
| Activity (`/admin/activity`) | Full change history with version badges, timestamps and Open links |
| Media library (`/admin/media`) | Upload, search, add a photo to a gallery album, Details dialog to rename, replace the file, edit alt text or delete |
| Brand & Global (`/admin/settings`) | Forms for organisation details, social links, donation (UPI/QR/amounts), SEO, footer, footer columns and menu navigation. JSON hidden under Advanced |
| Form inbox (`/admin/inbox`) | Read contact/volunteer/partner/newsletter submissions and update status |

Changes are written to Postgres immediately and the public site reads them on
the next load. Every public page falls back to its original static JSX if the
API is unreachable, so the site never goes blank.

Every section save creates a row in `section_versions` (snapshot of the section
and its items). Restoring a version replaces the current content and records a
new version, so nothing is lost.

The admin UI is a separate layout under `/admin/*` (no public navbar/footer).
Tests: `npm run test:e2e` (real Chrome), `npm run smoke:render`, `npm run smoke:admin`.

## Data model

```
pages 1─* sections 1─* section_items
                  └─ image_id ──► media
pages  … og_image_id ──► media
app_settings   (key/value JSONB, is_public flag)
form_submissions
audit_log
admin_users
```

- `pages.path` matches the React Router route (`/`, `/about`, `/programs/education`).
- `sections.type` selects which React component renders the block.
- `section_items.data` holds the repeatable content (JSONB) — titles, quotes, tags, CTAs.
- `media` rows store the object URL; bytes live in the bucket.

### Section types and their JSON shapes

| `type` | Rendered as | `data` on each item | `settings` |
|---|---|---|---|
| `banner` | Full-width image banner | — | — (uses section `image_id` / `mobile_image_id`) |
| `hero` | Page hero with CTAs | — | `headingPrefix`, `headingAccent`, `primaryCta{label,to,icon}`, `secondaryCta{label,to}`, `centered`, `compact` |
| `stats` | "Who We Are" + numbers + feature cards | `{value, label}` | `{cards:[{title, body, icon, variant}]}` |
| `projects` | Project / mission cards | `{title, description, tag, link}` | `{layout, showAllLink, viewAllLabel}` |
| `missionVision` | Two text blocks + optional image | `{title, body}` | `{headingWhite, headingAccent}` |
| `involved` | "Get Involved" cards | `{title, body, icon, ctaLabel, ctaTo, ctaIcon}` | — |
| `stories` | Story articles | `{tag, date, title, description}` | — |
| `testimonials` | Quote cards | `{quote, name, role, initials, color}` | — |
| `partners` | Logo marquee | `{name, link}` + `image_id` | `{speed}` |
| `celebrities` | Celebrity notes (new) | `{name, role, message}` + `image_id` | — |
| `gallery` | Image grid | `{title, description, category}` + `image_id` | `{columns}` |
| `team` | Team member cards | `{name, role, bio}` + `image_id` | — |
| `documents` | PDF list | `{title, description, type, file}` | — |
| `cardsGrid` | Generic icon cards | `{name, icon, body}` | `{columns}` |
| `richText` | Long text block | — | — (uses section `body`, `\n\n` = new paragraph) |
| `founder` | Image + bio + CTA | — | `{cta:{label,to}}` |
| `cta` | Call-to-action band | — | `{primaryCta, secondaryCta}` |
| `donation` | Amount picker + QR | — | `{presets:[…]}` |
| `contactInfo` | Address / phone / email / bank | — | — |
| `form` | Form bound to `/api/forms/*` | — | `{formType, submitLabel, fields:[…]}` |
| `detailHero` | Program hero | — | — |
| `detailIntro` | Program intro (text + image) | — | — |
| `detailStats` | Program stat strip | `{value, label}` | — |

Adding a **new layout** means adding a React component and a type mapping.
Adding **new content** (mission, testimonial, gallery image, section of an
existing type) needs no code.

## Public API

```
GET /api/content/site                 → { settings, version }
GET /api/content/pages                → { pages: [{path,name,nav_label}] }
GET /api/content/page?route=/        → { page, sections:[{...section, items:[...]}], version }
```

Every section/item carries resolved media fields:

```
image_url, image_thumb_url, image_alt_text, image_width, image_height, mobile_image_url
```

Caching: `s-maxage=30, stale-while-revalidate=300`. A content version in
`content_meta` increments on every write, so a client can poll cheaply.

## Admin API

All routes require the session cookie except `login`.

```
POST   /api/admin/login                 {email,password} → sets HttpOnly cookie
POST   /api/admin/logout
GET    /api/admin/me
GET    /api/admin/bootstrap             counts + page list

GET    /api/admin/pages
GET    /api/admin/page?id=…|?route=/    full page incl. hidden sections
POST   /api/admin/pages
PATCH  /api/admin/pages                 {id, …fields}
DELETE /api/admin/pages?id=

POST   /api/admin/sections              {page_id, type, heading, …}
PATCH  /api/admin/sections              {id, …fields}
DELETE /api/admin/sections?id=
POST   /api/admin/sections/reorder      {ids:[…]}
POST   /api/admin/sections/duplicate    {id}

POST   /api/admin/items                 {section_id, data, image_id}
PATCH  /api/admin/items                 {id, data, image_id, is_visible, …}
DELETE /api/admin/items?id=
POST   /api/admin/items/reorder         {ids:[…]}
POST   /api/admin/items/duplicate       {id}

GET    /api/admin/media?kind=&q=&limit=&offset=
POST   /api/admin/media/sign            {filename, contentType, size} → Cloudinary signature
POST   /api/admin/media/complete        {public_id, secure_url, width, height, …}
PATCH  /api/admin/media                 {id, alt, title}
DELETE /api/admin/media?id=

GET    /api/admin/settings
PUT    /api/admin/settings              {items:[{key, value, is_public}]}

GET    /api/admin/submissions?type=&status=
PATCH  /api/admin/submissions           {id, status}
DELETE /api/admin/submissions?id=

GET    /api/admin/audit?limit=
```

## Media upload flow

Images are compressed in the browser, then uploaded **directly to Cloudinary**;
files never pass through the API (Vercel caps request bodies at ~4.5 MB).

```js
// 1. compress: canvas resize to max 2000px, export JPEG q0.85
//    (PNG stays PNG so transparency is preserved)
//    see compressImage in client/src/lib/api.js

// 2. ask the API for a signed upload
const sign = await fetch("/api/admin/media/sign", {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ filename, contentType, size }),
}).then((r) => r.json());

// 3. POST the file to Cloudinary
const form = new FormData();
form.append("file", blob, filename);
form.append("api_key", sign.apiKey);
form.append("timestamp", sign.timestamp);
form.append("signature", sign.signature);
form.append("folder", sign.folder);          // ashray/uploads
const uploaded = await fetch(sign.uploadUrl, { method: "POST", body: form }).then((r) => r.json());

// 4. register the asset in Postgres
const { media } = await fetch("/api/admin/media/complete", {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    public_id: uploaded.public_id,
    secure_url: uploaded.secure_url,
    format: uploaded.format,
    bytes: uploaded.bytes,
    width: uploaded.width,
    height: uploaded.height,
    alt: "Description",
    title: filename,
  }),
}).then((r) => r.json());
```

Allowed: JPG, PNG, WebP, AVIF, GIF (≤15 MB), PDF (≤25 MB). Delivery URLs are
stored with `f_auto,q_auto,w_1920,c_limit` (full) and `w_800` (thumb), so
visitors get WebP/AVIF from Cloudinary's CDN.

The `media` table stores the Cloudinary `public_id` in `storage_key` and the
optimized URLs in `url` / `thumb_url`. Deleting a row also destroys the
Cloudinary asset. Replacing an image from **Details** keeps the same row, so
every page using it updates automatically; the old Cloudinary file is removed.
Legal PDFs remain in `client/public/documents`.

### Migrating existing images

The one-time migration is already applied: 155 images were compressed
(123 MB → 27.9 MB) and uploaded to `ashray/`. To repeat it:

```bash
npm run media:migrate     # compress + upload, writes a resumable manifest
npm run media:apply-db    # rewrite media rows and settings/content JSON
npm run media:apply-code  # rewrite /images/... literals in source files
```

## Deploying to Vercel

1. **Root Directory must be the repository root** (Project → Settings → General →
   Root Directory — leave it empty). Do not point it at `client/`, or the
   `api/` folder is not deployed and `/api/*` will return the SPA.
2. Vercel runs `npm install` at the root (one package.json), builds with
   `npm run build` (`vite build client`) into `client/dist`, and deploys
   `api/index.js`.
3. Add every variable from `.env.local` (except `MIGRATION_DATABASE_URL`) in
   **Project → Settings → Environment Variables** for Production and Preview.
4. Set `PUBLIC_SITE_URL` to the real domain (needed for secure cookies).
5. Redeploy.

`vercel.json` routes `/api/:match*` to `/api/index?__path=:match*` **before**
the SPA rewrite. `api/index.js` is a single static function (Vercel handles
static function filenames more reliably than root catch-alls) that dispatches
to the real handlers in `server/api`.

After deploying, `https://your-domain/api/content/site` must return JSON. If it
returns HTML, the Root Directory is wrong or the environment variables are
missing.

## Security checklist

- [x] DB credentials and Cloudinary secret are server-only
- [x] Least-privilege Postgres role (`ashray_app`) — no DDL, no role management
- [x] HttpOnly + SameSite=Strict session cookie, 7-day expiry, signed HMAC
- [x] scrypt password hashing (no plaintext, no fast hashes)
- [x] Login throttling (8 attempts / 15 min / IP)
- [x] All writes validated with Zod
- [x] Uploads restricted by MIME type, size, key pattern; verified with HeadObject
- [x] Honeypot + rate limit on public forms
- [x] Audit log for every write
- [ ] Add `noindex` / keep `/admin` out of the nav (Phase 3)
- [ ] Sanitise rich-text HTML on render if you enable an HTML editor
- [ ] Rotate the storage credential if it is ever exposed outside `.env.local`
- [ ] Enable Neon point-in-time restore / scheduled snapshots for production

## Phase 2 / 3 work remaining

1. **Public site reads the API** — done. Every page renders from the CMS
   (`client/src/components/Sections/SectionRenderer.jsx` +
   `CmsPage.jsx`), and the navbar/footer read `nav`, `footer`, `socials` and
   `org` from settings. The previous JSX remains as an offline fallback.
2. **Admin UI** — done. `/admin` covers login, pages, sections, items, media,
   settings and the form inbox.
3. **Polish** — per-page SEO meta, preview mode, image variants, submission
   email notifications (Resend), multiple admin roles.
