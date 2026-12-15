import { z } from "zod";
import {
  db,
  getAdminPage,
  getBootstrap,
  listAdminPages,
  nextItemOrder,
  nextSectionOrder,
  writeAudit,
} from "../_lib/db.js";
import {
  checkLoginRate,
  clearedSessionCookie,
  createSessionToken,
  hashPassword,
  requireAdmin,
  resetLoginRate,
  sessionCookie,
  verifyPassword,
} from "../_lib/auth.js";
import {
  HttpError,
  clientIp,
  handle,
  pathSegments,
  readJson,
  sendJson,
} from "../_lib/http.js";
import {
  createUploadSignature,
  cloudinaryConfig,
  deliveryUrls,
  destroyAsset,
} from "../_lib/cloudinary.js";

/* -------------------------------------------------------------------------- */
/* Validation                                                                 */
/* -------------------------------------------------------------------------- */

const UUID = z.string().uuid();

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

const pageCreateSchema = z.object({
  path: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(200),
  nav_label: z.string().trim().max(200).nullish(),
  seo_title: z.string().max(300).nullish(),
  seo_description: z.string().max(600).nullish(),
  is_published: z.boolean().optional(),
  sort_order: z.number().int().optional(),
});

const PAGE_COLUMNS = {
  path: "text",
  name: "text",
  nav_label: "text",
  seo_title: "text",
  seo_description: "text",
  og_image_id: "uuid",
  is_published: "bool",
  sort_order: "int",
};

const sectionCreateSchema = z.object({
  page_id: UUID,
  type: z.string().trim().min(1).max(60),
  anchor: z.string().max(120).nullish(),
  eyebrow: z.string().max(300).nullish(),
  heading: z.string().max(500).nullish(),
  subheading: z.string().max(4000).nullish(),
  body: z.string().max(50000).nullish(),
  image_id: UUID.nullish(),
  mobile_image_id: UUID.nullish(),
  image_alt: z.string().max(500).nullish(),
  is_visible: z.boolean().optional(),
  settings: z.record(z.string(), z.any()).optional(),
});

const SECTION_COLUMNS = {
  type: "text",
  anchor: "text",
  eyebrow: "text",
  heading: "text",
  subheading: "text",
  body: "text",
  image_id: "uuid",
  mobile_image_id: "uuid",
  image_alt: "text",
  sort_order: "int",
  is_visible: "bool",
  settings: "jsonb",
};

const itemCreateSchema = z.object({
  section_id: UUID,
  data: z.record(z.string(), z.any()).optional(),
  image_id: UUID.nullish(),
  mobile_image_id: UUID.nullish(),
  is_visible: z.boolean().optional(),
});

const ITEM_COLUMNS = {
  data: "jsonb",
  image_id: "uuid",
  mobile_image_id: "uuid",
  sort_order: "int",
  is_visible: "bool",
};

const reorderSchema = z.object({
  ids: z.array(UUID).min(1).max(500),
  page_id: UUID.optional(),
  section_id: UUID.optional(),
});

const mediaSignSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  contentType: z.string().trim().min(3).max(120),
  size: z.number().int().positive(),
});

const mediaCompleteSchema = z.object({
  public_id: z.string().trim().min(1).max(500),
  secure_url: z.string().url().max(2000),
  format: z.string().trim().max(20).nullish(),
  bytes: z.number().int().nonnegative().optional(),
  resource_type: z.enum(["image", "video", "raw"]).optional(),
  original_filename: z.string().trim().max(300).nullish(),
  width: z.number().int().positive().nullish(),
  height: z.number().int().positive().nullish(),
  alt: z.string().max(500).nullish(),
  title: z.string().max(300).nullish(),
});

const mediaReplaceSchema = mediaCompleteSchema.extend({
  id: UUID,
});

const settingsSchema = z.object({
  items: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(120),
        value: z.any(),
        is_public: z.boolean().optional(),
      }),
    )
    .max(200),
});

const MEDIA_TYPES = {
  "image/jpeg": { kind: "image", max: 15 * 1024 * 1024 },
  "image/png": { kind: "image", max: 15 * 1024 * 1024 },
  "image/webp": { kind: "image", max: 15 * 1024 * 1024 },
  "image/avif": { kind: "image", max: 15 * 1024 * 1024 },
  "image/gif": { kind: "image", max: 15 * 1024 * 1024 },
  "application/pdf": { kind: "pdf", max: 25 * 1024 * 1024 },
};

function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new HttpError(422, "Validation failed", z.flattenError(result.error));
  }
  return result.data;
}

/** Build a parameterised UPDATE from a whitelist of columns. */
function buildUpdate(table, columns, id, input) {
  const assignments = [];
  const values = [id];

  for (const [column, type] of Object.entries(columns)) {
    if (!(column in input) || input[column] === undefined) continue;
    const value = type === "jsonb" ? JSON.stringify(input[column] ?? {}) : input[column];
    values.push(value);
    assignments.push(`${column} = $${values.length}${type === "jsonb" ? "::jsonb" : ""}`);
  }

  if (!assignments.length) return null;
  return {
    text: `update ${table} set ${assignments.join(", ")} where id = $1 returning *`,
    values,
  };
}

async function bumpVersion(sql) {
  await sql`
    insert into content_meta (key, value)
    values ('version', '{"value":1}'::jsonb)
    on conflict (key) do update
      set value = jsonb_build_object(
        'value',
        coalesce((content_meta.value ->> 'value')::int, 0) + 1
      ),
      updated_at = now()
  `;
}

/* -------------------------------------------------------------------------- */
/* Version history + activity                                                 */
/* -------------------------------------------------------------------------- */

async function recordSectionVersion(sql, sectionId, adminId, label) {
  const [section] = await sql`select * from sections where id = ${sectionId}`;
  if (!section) return null;
  const items = await sql`
    select * from section_items where section_id = ${sectionId}
    order by sort_order, created_at
  `;
  const [row] = await sql`
    select coalesce(max(version), 0)::int as max
    from section_versions where section_id = ${sectionId}
  `;
  const version = (row?.max || 0) + 1;
  const [created] = await sql`
    insert into section_versions (section_id, version, snapshot, label, created_by)
    values (${sectionId}, ${version}, ${JSON.stringify({ section, items })}::jsonb,
            ${label ?? null}, ${adminId ?? null})
    returning id, version
  `;
  return created;
}

function activityRows(sql, limit) {
  return sql`
    select a.id, a.action, a.entity, a.entity_id, a.created_at,
           u.email as admin_email,
           coalesce(sec.heading, sec.type, pg.name, m.title, si.data->>'title') as label,
           coalesce(p.name, p2.name, pg.name) as page_name,
           coalesce(p.id, p2.id, pg.id) as page_id,
           coalesce(sec.id, s2.id) as section_id,
           (select max(v.version) from section_versions v
             where v.section_id = coalesce(sec.id, s2.id)) as version
    from audit_log a
    left join admin_users u on u.id = a.admin_id
    left join sections sec on a.entity = 'section' and sec.id::text = a.entity_id
    left join pages p on p.id = sec.page_id
    left join section_items si on a.entity = 'item' and si.id::text = a.entity_id
    left join sections s2 on s2.id = si.section_id
    left join pages p2 on p2.id = s2.page_id
    left join pages pg on a.entity = 'page' and pg.id::text = a.entity_id
    left join media m on a.entity = 'media' and m.id::text = a.entity_id
    order by a.created_at desc
    limit ${limit}
  `;
}

/* -------------------------------------------------------------------------- */
/* Auth routes                                                                */
/* -------------------------------------------------------------------------- */

async function login(req, res) {
  const ip = clientIp(req);
  checkLoginRate(ip);

  const body = parse(loginSchema, await readJson(req));
  const sql = db();

  const [user] = await sql`
    select id, email, name, role, password_hash, is_active
    from admin_users
    where lower(email) = lower(${body.email})
    limit 1
  `;

  const ok = Boolean(user && user.is_active) &&
    (await verifyPassword(body.password, user.password_hash));

  if (!ok) {
    // Constant-ish delay to slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 350));
    throw new HttpError(401, "Invalid email or password");
  }

  resetLoginRate(ip);
  await sql`update admin_users set last_login_at = now() where id = ${user.id}`;

  const token = await createSessionToken(user);
  return sendJson(
    res,
    200,
    { user: { id: user.id, email: user.email, name: user.name, role: user.role } },
    { "Set-Cookie": sessionCookie(token), "Cache-Control": "no-store" },
  );
}

async function logout(req, res) {
  return sendJson(res, 200, { ok: true }, {
    "Set-Cookie": clearedSessionCookie(),
    "Cache-Control": "no-store",
  });
}

async function me(req, res, session) {
  const [user] = await db()`
    select id, email, name, role, last_login_at
    from admin_users where id = ${session.sub}
  `;
  if (!user) throw new HttpError(401, "Account no longer exists");
  return sendJson(res, 200, { user }, { "Cache-Control": "no-store" });
}

/* -------------------------------------------------------------------------- */
/* Router                                                                     */
/* -------------------------------------------------------------------------- */

export default handle(async (req, res) => {
  const segments = pathSegments(req);
  const key = `${req.method} ${segments.join("/")}`;

  if (key === "POST login") return login(req, res);
  if (key === "POST logout") return logout(req, res);

  const session = await requireAdmin(req);
  const sql = db();
  const body = ["POST", "PATCH", "PUT"].includes(req.method) ? await readJson(req) : {};

  switch (key) {
    /* -- session ---------------------------------------------------------- */
    case "GET me":
      return me(req, res, session);

    /* -- dashboard -------------------------------------------------------- */
    case "GET bootstrap":
      return sendJson(res, 200, await getBootstrap(), { "Cache-Control": "no-store" });

    case "GET overview": {
      const [pages, sections, statsRows, recent] = await Promise.all([
        sql`
          select p.id, p.path, p.name, p.nav_label, p.is_published, p.sort_order
          from pages p order by p.sort_order, p.name
        `,
        sql`
          select s.id, s.page_id, s.type, s.heading, s.sort_order, s.is_visible
          from sections s order by s.sort_order, s.created_at
        `,
        sql`
          select
            (select count(*) from sections where is_visible = true)::int as published_sections,
            (select count(*) from sections)::int as total_sections,
            (select count(*) from media)::int as media_count,
            (select updated_at from content_meta where key = 'version') as last_published
        `,
        activityRows(sql, 5),
      ]);

      const grouped = pages.map((page) => ({
        ...page,
        sections: sections.filter((section) => section.page_id === page.id),
      }));

      return sendJson(
        res,
        200,
        { stats: statsRows[0], pages: grouped, recent },
        { "Cache-Control": "no-store" },
      );
    }

    case "GET activity": {
      const limit = Math.min(Number(req.query?.limit) || 60, 200);
      const rows = await activityRows(sql, limit);
      return sendJson(res, 200, { activity: rows }, { "Cache-Control": "no-store" });
    }

    case "GET versions": {
      const sectionId = String(req.query?.section_id || "");
      if (!UUID.safeParse(sectionId).success) throw new HttpError(422, "Valid section_id is required");
      const rows = await sql`
        select v.id, v.section_id, v.version, v.label, v.created_at,
               u.email as created_by_email
        from section_versions v
        left join admin_users u on u.id = v.created_by
        where v.section_id = ${sectionId}
        order by v.version desc
        limit 30
      `;
      return sendJson(res, 200, { versions: rows }, { "Cache-Control": "no-store" });
    }

    case "POST versions/restore": {
      if (!UUID.safeParse(body.id).success) throw new HttpError(422, "Valid id is required");
      const [version] = await sql`select * from section_versions where id = ${body.id}`;
      if (!version) throw new HttpError(404, "Version not found");

      const snapshot = version.snapshot || {};
      const section = snapshot.section || {};
      const items = Array.isArray(snapshot.items) ? snapshot.items : [];

      const [updated] = await sql`
        update sections set
          type = coalesce(${section.type ?? null}, type),
          anchor = ${section.anchor ?? null},
          eyebrow = ${section.eyebrow ?? null},
          heading = ${section.heading ?? null},
          subheading = ${section.subheading ?? null},
          body = ${section.body ?? null},
          image_id = ${section.image_id ?? null},
          mobile_image_id = ${section.mobile_image_id ?? null},
          image_alt = ${section.image_alt ?? null},
          is_visible = coalesce(${section.is_visible ?? null}, is_visible),
          settings = ${JSON.stringify(section.settings ?? {})}::jsonb
        where id = ${version.section_id}
        returning id, page_id
      `;
      if (!updated) throw new HttpError(404, "Section no longer exists");

      await sql`delete from section_items where section_id = ${version.section_id}`;
      for (const item of items) {
        await sql`
          insert into section_items (id, section_id, data, image_id, mobile_image_id,
            sort_order, is_visible)
          values (${item.id}, ${version.section_id}, ${JSON.stringify(item.data ?? {})}::jsonb,
            ${item.image_id ?? null}, ${item.mobile_image_id ?? null},
            ${item.sort_order ?? 0}, ${item.is_visible ?? true})
        `;
      }

      await recordSectionVersion(sql, version.section_id, session.sub, `Restored v${version.version}`);
      await writeAudit(sql, {
        adminId: session.sub,
        action: "restore",
        entity: "section",
        entityId: version.section_id,
        diff: { version: version.version },
      });
      await bumpVersion(sql);

      return sendJson(res, 200, { ok: true, section_id: version.section_id, page_id: updated.page_id });
    }

    /* -- pages ------------------------------------------------------------ */
    case "GET pages":
      return sendJson(res, 200, { pages: await listAdminPages() });

    case "GET page": {
      const page = req.query?.id
        ? await getAdminPage({ id: String(req.query.id) })
        : await getAdminPage({ route: String(req.query?.route || "/") });
      if (!page) throw new HttpError(404, "Page not found");
      return sendJson(res, 200, page);
    }

    case "POST pages": {
      const input = parse(pageCreateSchema, body);
      const [row] = await sql`
        insert into pages (path, name, nav_label, seo_title, seo_description,
                           is_published, sort_order)
        values (${input.path}, ${input.name}, ${input.nav_label ?? null},
                ${input.seo_title ?? null}, ${input.seo_description ?? null},
                ${input.is_published ?? true},
                ${input.sort_order ?? (await nextPageOrder())})
        returning *
      `;
      await writeAudit(sql, { adminId: session.sub, action: "create", entity: "page", entityId: row.id });
      await bumpVersion(sql);
      return sendJson(res, 201, { page: row });
    }

    case "PATCH pages": {
      if (!body.id) throw new HttpError(422, "id is required");
      const update = buildUpdate("pages", PAGE_COLUMNS, body.id, body);
      if (!update) throw new HttpError(422, "Nothing to update");
      const rows = await sql.query(update.text, update.values);
      if (!rows.length) throw new HttpError(404, "Page not found");
      await writeAudit(sql, { adminId: session.sub, action: "update", entity: "page", entityId: body.id, diff: body });
      await bumpVersion(sql);
      return sendJson(res, 200, { page: rows[0] });
    }

    case "DELETE pages": {
      const id = String(req.query?.id || "");
      if (!UUID.safeParse(id).success) throw new HttpError(422, "Valid id is required");
      const rows = await sql`delete from pages where id = ${id} returning id`;
      if (!rows.length) throw new HttpError(404, "Page not found");
      await writeAudit(sql, { adminId: session.sub, action: "delete", entity: "page", entityId: id });
      await bumpVersion(sql);
      return sendJson(res, 200, { deleted: id });
    }

    /* -- sections --------------------------------------------------------- */
    case "POST sections": {
      const input = parse(sectionCreateSchema, body);
      const order = await nextSectionOrder(input.page_id);
      const [row] = await sql`
        insert into sections (page_id, type, anchor, eyebrow, heading, subheading,
          body, image_id, mobile_image_id, image_alt, sort_order, is_visible, settings)
        values (${input.page_id}, ${input.type}, ${input.anchor ?? null},
          ${input.eyebrow ?? null}, ${input.heading ?? null},
          ${input.subheading ?? null}, ${input.body ?? null},
          ${input.image_id ?? null}, ${input.mobile_image_id ?? null},
          ${input.image_alt ?? null}, ${order}, ${input.is_visible ?? true},
          ${JSON.stringify(input.settings ?? {})}::jsonb)
        returning *
      `;
      await writeAudit(sql, { adminId: session.sub, action: "create", entity: "section", entityId: row.id });
      await recordSectionVersion(sql, row.id, session.sub, "Created");
      await bumpVersion(sql);
      return sendJson(res, 201, { section: { ...row, items: [] } });
    }

    case "PATCH sections": {
      if (!body.id) throw new HttpError(422, "id is required");
      const update = buildUpdate("sections", SECTION_COLUMNS, body.id, body);
      if (!update) throw new HttpError(422, "Nothing to update");
      const rows = await sql.query(update.text, update.values);
      if (!rows.length) throw new HttpError(404, "Section not found");
      await writeAudit(sql, { adminId: session.sub, action: "update", entity: "section", entityId: body.id, diff: body });
      await recordSectionVersion(sql, body.id, session.sub, "Section updated");
      await bumpVersion(sql);
      return sendJson(res, 200, { section: rows[0] });
    }

    case "DELETE sections": {
      const id = String(req.query?.id || "");
      if (!UUID.safeParse(id).success) throw new HttpError(422, "Valid id is required");
      const rows = await sql`delete from sections where id = ${id} returning id`;
      if (!rows.length) throw new HttpError(404, "Section not found");
      await writeAudit(sql, { adminId: session.sub, action: "delete", entity: "section", entityId: id });
      await bumpVersion(sql);
      return sendJson(res, 200, { deleted: id });
    }

    case "POST sections/reorder": {
      const input = parse(reorderSchema, body);
      const queries = input.ids.map(
        (id, index) => sql`update sections set sort_order = ${index} where id = ${id}`,
      );
      await sql.transaction(queries);
      await bumpVersion(sql);
      return sendJson(res, 200, { ok: true });
    }

    case "POST sections/duplicate": {
      if (!body.id) throw new HttpError(422, "id is required");
      const [source] = await sql`select * from sections where id = ${body.id}`;
      if (!source) throw new HttpError(404, "Section not found");
      const order = await nextSectionOrder(source.page_id);
      const [copy] = await sql`
        insert into sections (page_id, type, anchor, eyebrow, heading, subheading,
          body, image_id, mobile_image_id, image_alt, sort_order, is_visible, settings)
        values (${source.page_id}, ${source.type}, ${source.anchor},
          ${source.eyebrow}, ${`${source.heading ?? ""} (copy)`.trim()},
          ${source.subheading}, ${source.body}, ${source.image_id},
          ${source.mobile_image_id}, ${source.image_alt}, ${order},
          ${source.is_visible}, ${JSON.stringify(source.settings ?? {})}::jsonb)
        returning *
      `;
      const items = await sql`select * from section_items where section_id = ${source.id} order by sort_order`;
      for (const item of items) {
        await sql`
          insert into section_items (section_id, data, image_id, mobile_image_id, sort_order, is_visible)
          values (${copy.id}, ${JSON.stringify(item.data ?? {})}::jsonb, ${item.image_id},
                  ${item.mobile_image_id}, ${item.sort_order}, ${item.is_visible})
        `;
      }
      await bumpVersion(sql);
      await recordSectionVersion(sql, copy.id, session.sub, "Duplicated");
      return sendJson(res, 201, { section: copy });
    }

    /* -- items ------------------------------------------------------------ */
    case "POST items": {
      const input = parse(itemCreateSchema, body);
      const order = await nextItemOrder(input.section_id);
      const [row] = await sql`
        insert into section_items (section_id, data, image_id, mobile_image_id,
          sort_order, is_visible)
        values (${input.section_id}, ${JSON.stringify(input.data ?? {})}::jsonb,
          ${input.image_id ?? null}, ${input.mobile_image_id ?? null},
          ${order}, ${input.is_visible ?? true})
        returning *
      `;
      await writeAudit(sql, { adminId: session.sub, action: "create", entity: "item", entityId: row.id });
      await recordSectionVersion(sql, input.section_id, session.sub, "Item added");
      await bumpVersion(sql);
      return sendJson(res, 201, { item: row });
    }

    case "PATCH items": {
      if (!body.id) throw new HttpError(422, "id is required");
      const update = buildUpdate("section_items", ITEM_COLUMNS, body.id, body);
      if (!update) throw new HttpError(422, "Nothing to update");
      const rows = await sql.query(update.text, update.values);
      if (!rows.length) throw new HttpError(404, "Item not found");
      await writeAudit(sql, { adminId: session.sub, action: "update", entity: "item", entityId: body.id, diff: body });
      await recordSectionVersion(sql, rows[0].section_id, session.sub, "Item updated");
      await bumpVersion(sql);
      return sendJson(res, 200, { item: rows[0] });
    }

    case "DELETE items": {
      const id = String(req.query?.id || "");
      if (!UUID.safeParse(id).success) throw new HttpError(422, "Valid id is required");
      const rows = await sql`delete from section_items where id = ${id} returning id, section_id`;
      if (!rows.length) throw new HttpError(404, "Item not found");
      await writeAudit(sql, { adminId: session.sub, action: "delete", entity: "item", entityId: id });
      await recordSectionVersion(sql, rows[0].section_id, session.sub, "Item removed");
      await bumpVersion(sql);
      return sendJson(res, 200, { deleted: id });
    }

    case "POST items/reorder": {
      const input = parse(reorderSchema, body);
      const queries = input.ids.map(
        (id, index) => sql`update section_items set sort_order = ${index} where id = ${id}`,
      );
      await sql.transaction(queries);
      const [first] = await sql`select section_id from section_items where id = ${input.ids[0]}`;
      if (first) await recordSectionVersion(sql, first.section_id, session.sub, "Items reordered");
      await bumpVersion(sql);
      return sendJson(res, 200, { ok: true });
    }

    case "POST items/duplicate": {
      if (!body.id) throw new HttpError(422, "id is required");
      const [source] = await sql`select * from section_items where id = ${body.id}`;
      if (!source) throw new HttpError(404, "Item not found");
      const order = await nextItemOrder(source.section_id);
      const [copy] = await sql`
        insert into section_items (section_id, data, image_id, mobile_image_id,
          sort_order, is_visible)
        values (${source.section_id}, ${JSON.stringify(source.data ?? {})}::jsonb,
          ${source.image_id}, ${source.mobile_image_id}, ${order}, ${source.is_visible})
        returning *
      `;
      await bumpVersion(sql);
      await recordSectionVersion(sql, source.section_id, session.sub, "Item duplicated");
      return sendJson(res, 201, { item: copy });
    }

    /* -- media ------------------------------------------------------------ */
    case "GET galleries": {
      const rows = await sql`
        select s.id, s.heading, s.page_id,
               p.name as page_name, p.path as page_path,
               (select count(*) from section_items si where si.section_id = s.id)::int as item_count
        from sections s
        join pages p on p.id = s.page_id
        where s.type = 'gallery'
        order by p.sort_order, s.sort_order
      `;
      return sendJson(res, 200, { galleries: rows });
    }

    case "GET media": {
      const limit = Math.min(Number(req.query?.limit) || 60, 200);
      const offset = Math.max(Number(req.query?.offset) || 0, 0);
      const kind = req.query?.kind ? String(req.query.kind) : null;
      const q = req.query?.q ? `%${String(req.query.q)}%` : null;

      const rows = await sql`
        select * from media
        where (${kind}::text is null or kind = ${kind})
          and (${q}::text is null or title ilike ${q} or alt ilike ${q} or storage_key ilike ${q})
        order by created_at desc
        limit ${limit} offset ${offset}
      `;
      return sendJson(res, 200, { media: rows });
    }

    case "POST media/sign": {
      const input = parse(mediaSignSchema, body);
      const type = MEDIA_TYPES[input.contentType.toLowerCase()];
      if (!type) throw new HttpError(415, "Unsupported file type. Use JPG, PNG, WebP, AVIF, GIF or PDF.");
      if (input.size > type.max) {
        throw new HttpError(413, `File is too large. Max ${Math.round(type.max / 1024 / 1024)} MB.`);
      }

      const signed = createUploadSignature();
      return sendJson(res, 200, {
        ...signed,
        maxBytes: type.max,
        expiresIn: 600,
      });
    }

    case "POST media/complete": {
      const input = parse(mediaCompleteSchema, body);
      const config = cloudinaryConfig();
      const prefix = `${config.folder}/uploads/`;

      if (!input.public_id.startsWith(prefix)) {
        throw new HttpError(422, "Unexpected Cloudinary public id");
      }
      if (!input.secure_url.startsWith(`https://res.cloudinary.com/${config.cloudName}/`)) {
        throw new HttpError(422, "Unexpected Cloudinary URL");
      }

      const existing = await sql`select * from media where storage_key = ${input.public_id}`;
      if (existing.length) return sendJson(res, 200, { media: existing[0] });

      const urls = deliveryUrls(input.secure_url);
      const format = String(input.format || "").toLowerCase();
      const kind = format === "pdf" ? "pdf" : input.resource_type === "video" ? "video" : "image";
      const mime =
        kind === "pdf"
          ? "application/pdf"
          : `${input.resource_type === "raw" ? "application" : input.resource_type || "image"}/${format || "jpeg"}`;

      const [row] = await sql`
        insert into media (storage_key, url, thumb_url, kind, mime, size_bytes,
          width, height, title, alt, source, created_by)
        values (${input.public_id}, ${urls.url}, ${urls.thumbUrl},
          ${kind}, ${mime}, ${input.bytes ?? null},
          ${input.width ?? null}, ${input.height ?? null},
          ${input.title || input.original_filename || null}, ${input.alt ?? null},
          ${"cloudinary"}, ${session.sub})
        returning *
      `;
      await writeAudit(sql, { adminId: session.sub, action: "create", entity: "media", entityId: row.id });
      return sendJson(res, 201, { media: row });
    }

    case "POST media/replace": {
      const input = parse(mediaReplaceSchema, body);
      const config = cloudinaryConfig();

      if (!input.public_id.startsWith(`${config.folder}/uploads/`)) {
        throw new HttpError(422, "Unexpected Cloudinary public id");
      }
      if (!input.secure_url.startsWith(`https://res.cloudinary.com/${config.cloudName}/`)) {
        throw new HttpError(422, "Unexpected Cloudinary URL");
      }

      const [existing] = await sql`select * from media where id = ${input.id}`;
      if (!existing) throw new HttpError(404, "Media not found");

      const urls = deliveryUrls(input.secure_url);
      const format = String(input.format || "").toLowerCase();
      const kind = format === "pdf" ? "pdf" : input.resource_type === "video" ? "video" : "image";
      const mime =
        kind === "pdf"
          ? "application/pdf"
          : `${input.resource_type === "raw" ? "application" : input.resource_type || "image"}/${format || "jpeg"}`;

      const [row] = await sql`
        update media
        set storage_key = ${input.public_id},
            url = ${urls.url},
            thumb_url = ${urls.thumbUrl},
            kind = ${kind},
            mime = ${mime},
            size_bytes = ${input.bytes ?? null},
            width = ${input.width ?? null},
            height = ${input.height ?? null},
            source = ${"cloudinary"},
            updated_at = now()
        where id = ${input.id}
        returning *
      `;

      if (existing.source === "cloudinary" && existing.storage_key !== input.public_id) {
        try {
          await destroyAsset({
            publicId: existing.storage_key,
            resourceType: existing.kind === "video" ? "video" : "image",
          });
        } catch (error) {
          console.warn("[media] could not delete replaced asset", existing.storage_key, error?.message);
        }
      }

      await writeAudit(sql, {
        adminId: session.sub,
        action: "replace",
        entity: "media",
        entityId: input.id,
      });
      return sendJson(res, 200, { media: row });
    }

    case "PATCH media": {
      if (!body.id) throw new HttpError(422, "id is required");
      const update = buildUpdate("media", { alt: "text", title: "text" }, body.id, body);
      if (!update) throw new HttpError(422, "Nothing to update");
      const rows = await sql.query(update.text, update.values);
      if (!rows.length) throw new HttpError(404, "Media not found");
      return sendJson(res, 200, { media: rows[0] });
    }

    case "DELETE media": {
      const id = String(req.query?.id || "");
      if (!UUID.safeParse(id).success) throw new HttpError(422, "Valid id is required");
      const [row] = await sql`delete from media where id = ${id} returning *`;
      if (!row) throw new HttpError(404, "Media not found");
      if (row.source === "cloudinary") {
        try {
          await destroyAsset({
            publicId: row.storage_key,
            resourceType: row.kind === "video" ? "video" : "image",
          });
        } catch (error) {
          console.warn("[media] could not delete Cloudinary asset", row.storage_key, error?.message);
        }
      }
      await writeAudit(sql, { adminId: session.sub, action: "delete", entity: "media", entityId: id });
      return sendJson(res, 200, { deleted: id });
    }

    /* -- settings --------------------------------------------------------- */
    case "GET settings": {
      const rows = await sql`select key, value, is_public, updated_at from app_settings order by key`;
      return sendJson(res, 200, { settings: rows }, { "Cache-Control": "no-store" });
    }

    case "PUT settings": {
      const input = parse(settingsSchema, body);
      const queries = input.items.map(
        (item) => sql`
          insert into app_settings (key, value, is_public)
          values (${item.key}, ${JSON.stringify(item.value ?? null)}::jsonb, ${item.is_public ?? false})
          on conflict (key) do update
            set value = excluded.value,
                is_public = coalesce(${item.is_public ?? null}, app_settings.is_public),
                updated_at = now()
        `,
      );
      if (queries.length) await sql.transaction(queries);
      await bumpVersion(sql);
      await writeAudit(sql, { adminId: session.sub, action: "update", entity: "settings", diff: { keys: input.items.map((i) => i.key) } });
      return sendJson(res, 200, { ok: true, updated: input.items.length });
    }

    /* -- form submissions -------------------------------------------------- */
    case "GET submissions": {
      const limit = Math.min(Number(req.query?.limit) || 50, 200);
      const offset = Math.max(Number(req.query?.offset) || 0, 0);
      const type = req.query?.type ? String(req.query.type) : null;
      const status = req.query?.status ? String(req.query.status) : null;
      const rows = await sql`
        select * from form_submissions
        where (${type}::text is null or form_type = ${type})
          and (${status}::text is null or status = ${status})
        order by created_at desc
        limit ${limit} offset ${offset}
      `;
      return sendJson(res, 200, { submissions: rows });
    }

    case "PATCH submissions": {
      if (!body.id) throw new HttpError(422, "id is required");
      const status = parse(z.enum(["new", "read", "replied", "archived"]), body.status);
      const rows = await sql`update form_submissions set status = ${status} where id = ${body.id} returning *`;
      if (!rows.length) throw new HttpError(404, "Submission not found");
      return sendJson(res, 200, { submission: rows[0] });
    }

    case "DELETE submissions": {
      const id = String(req.query?.id || "");
      if (!UUID.safeParse(id).success) throw new HttpError(422, "Valid id is required");
      await sql`delete from form_submissions where id = ${id}`;
      return sendJson(res, 200, { deleted: id });
    }

    /* -- admin accounts ---------------------------------------------------- */
    case "POST admin-users": {
      const input = parse(
        z.object({
          email: z.string().email(),
          password: z.string().min(8).max(200),
          name: z.string().max(200).nullish(),
        }),
        body,
      );
      const [row] = await sql`
        insert into admin_users (email, name, password_hash, role)
        values (${input.email}, ${input.name ?? null}, ${await hashPassword(input.password)}, ${"admin"})
        returning id, email, name, role
      `;
      return sendJson(res, 201, { user: row });
    }

    /* -- audit ------------------------------------------------------------- */
    case "GET audit": {
      const limit = Math.min(Number(req.query?.limit) || 50, 200);
      const rows = await sql`
        select a.*, u.email as admin_email
        from audit_log a
        left join admin_users u on u.id = a.admin_id
        order by a.created_at desc
        limit ${limit}
      `;
      return sendJson(res, 200, { audit: rows });
    }

    default:
      throw new HttpError(404, "Unknown admin endpoint");
  }
});

/** Next page sort_order (small helper kept next to the page insert). */
async function nextPageOrder() {
  const [row] = await db()`select coalesce(max(sort_order), -1) + 1 as next from pages`;
  return row?.next ?? 0;
}
