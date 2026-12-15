-- ===========================================================================
-- Ashray Foundation — content CMS schema
-- Postgres 18 (Neon). Idempotent: safe to re-run.
--
-- Model: pages → sections → section_items + shared media library.
-- Every editable block of the website is a row here, so the admin panel can
-- create, edit, reorder or hide any section without a code deploy.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Admin users
-- ---------------------------------------------------------------------------
create table if not exists admin_users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null,
  name          text,
  password_hash text not null,
  role          text not null default 'admin',
  is_active     boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists admin_users_email_lower_idx
  on admin_users (lower(email));

-- ---------------------------------------------------------------------------
-- Key/value settings (org info, nav, footer, socials, bank/QR, SEO defaults)
-- is_public = true means it is safe to expose on the public /api/content/site
-- ---------------------------------------------------------------------------
create table if not exists app_settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  is_public  boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Media library: files live in Neon Object Storage, rows live here
-- ---------------------------------------------------------------------------
create table if not exists media (
  id           uuid primary key default gen_random_uuid(),
  storage_key  text not null unique,
  url          text not null,
  thumb_url    text,
  kind         text not null default 'image',   -- image | pdf | video | other
  mime         text,
  size_bytes   bigint,
  width        integer,
  height       integer,
  title        text,
  alt          text,
  source       text not null default 'storage', -- storage | legacy (existing /public files)
  created_by   uuid references admin_users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists media_kind_created_idx on media (kind, created_at desc);

-- ---------------------------------------------------------------------------
-- Pages (one row per public route)
-- ---------------------------------------------------------------------------
create table if not exists pages (
  id              uuid primary key default gen_random_uuid(),
  path            text not null unique,
  name            text not null,
  nav_label       text,
  seo_title       text,
  seo_description text,
  og_image_id     uuid references media(id) on delete set null,
  is_published    boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Sections (ordered blocks inside a page)
--   type examples: banner, hero, stats, projects, missionVision, involved,
--   stories, testimonials, partners, celebrities, gallery, team, documents,
--   richText, cta, faq, form
--   settings: per-block config (colors, columns, cta labels, etc.)
-- ---------------------------------------------------------------------------
create table if not exists sections (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references pages(id) on delete cascade,
  type        text not null,
  anchor      text,
  eyebrow     text,
  heading     text,
  subheading  text,
  body        text,
  image_id    uuid references media(id) on delete set null,
  mobile_image_id uuid references media(id) on delete set null,
  image_alt   text,
  sort_order  integer not null default 0,
  is_visible  boolean not null default true,
  settings    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists sections_page_order_idx
  on sections (page_id, sort_order);

-- ---------------------------------------------------------------------------
-- Section items (the repeatable cards inside a section)
--   data: { title, description, tag, link, quote, name, role, date, ... }
-- ---------------------------------------------------------------------------
create table if not exists section_items (
  id               uuid primary key default gen_random_uuid(),
  section_id       uuid not null references sections(id) on delete cascade,
  data             jsonb not null default '{}'::jsonb,
  image_id         uuid references media(id) on delete set null,
  mobile_image_id  uuid references media(id) on delete set null,
  sort_order       integer not null default 0,
  is_visible       boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists section_items_section_order_idx
  on section_items (section_id, sort_order);

-- ---------------------------------------------------------------------------
-- Form submissions (contact / volunteer / partner / newsletter)
-- ---------------------------------------------------------------------------
create table if not exists form_submissions (
  id          uuid primary key default gen_random_uuid(),
  form_type   text not null,
  name        text,
  email       text,
  phone       text,
  subject     text,
  message     text,
  payload     jsonb not null default '{}'::jsonb,
  status      text not null default 'new',   -- new | read | replied | archived
  ip_hash     text,
  created_at  timestamptz not null default now()
);

create index if not exists form_submissions_type_created_idx
  on form_submissions (form_type, created_at desc);

-- ---------------------------------------------------------------------------
-- Audit log
-- ---------------------------------------------------------------------------
create table if not exists audit_log (
  id         bigserial primary key,
  admin_id   uuid references admin_users(id) on delete set null,
  action     text not null,
  entity     text not null,
  entity_id  text,
  diff       jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_idx on audit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- Section versions (snapshots for history + restore)
-- ---------------------------------------------------------------------------
create table if not exists section_versions (
  id         uuid primary key default gen_random_uuid(),
  section_id uuid not null references sections(id) on delete cascade,
  version    integer not null,
  snapshot   jsonb not null,
  label      text,
  created_by uuid references admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists section_versions_section_version_idx
  on section_versions (section_id, version);

create index if not exists section_versions_section_created_idx
  on section_versions (section_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_admin_users_updated on admin_users;
create trigger trg_admin_users_updated before update on admin_users
  for each row execute function set_updated_at();

drop trigger if exists trg_media_updated on media;
create trigger trg_media_updated before update on media
  for each row execute function set_updated_at();

drop trigger if exists trg_pages_updated on pages;
create trigger trg_pages_updated before update on pages
  for each row execute function set_updated_at();

drop trigger if exists trg_sections_updated on sections;
create trigger trg_sections_updated before update on sections
  for each row execute function set_updated_at();

drop trigger if exists trg_section_items_updated on section_items;
create trigger trg_section_items_updated before update on section_items
  for each row execute function set_updated_at();
