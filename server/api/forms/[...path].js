import { createHash } from "node:crypto";
import { z } from "zod";
import { db } from "../_lib/db.js";
import { appendVolunteerToSheet } from "../_lib/googleSheet.js";
import {
  HttpError,
  clientIp,
  handle,
  pathSegments,
  readJson,
  sendJson,
} from "../_lib/http.js";

const common = {
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  subject: z.string().trim().max(200).optional().or(z.literal("")),
  message: z.string().trim().max(5000).optional().or(z.literal("")),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(200).optional().or(z.literal("")),
};

const contactSchema = z.object(common);
const timeString = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time")
  .optional()
  .or(z.literal(""));

const dateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date (YYYY-MM-DD)")
  .optional()
  .or(z.literal(""));

const volunteerSchema = z.object({
  ...common,
  area: z.string().trim().max(120).optional(),
  availability: z.string().trim().max(120).optional(),
  city: z.string().trim().min(1, "Please select your city or nearest station").max(120),
  age: z.number().int().min(13).max(100).optional(),
  profession: z.enum(["student", "working"]).optional().or(z.literal("")),
  collegeName: z.string().trim().max(160).optional().or(z.literal("")),
  course: z.string().trim().max(120).optional().or(z.literal("")),
  division: z.string().trim().max(80).optional().or(z.literal("")),
  totalHours: z.number().min(1).max(80).optional(),
  startDate: dateString,
  timeSlot: z.string().trim().max(80).optional().or(z.literal("")),
  // Legacy field names kept so older clients keep working.
  hoursPerWeek: z.number().min(1).max(80).optional(),
  startTime: timeString,
  endTime: timeString,
});
const partnerSchema = z.object({
  ...common,
  organisation: z.string().trim().max(200).optional(),
});
const newsletterSchema = z.object({
  email: z.string().trim().email().max(200),
  website: common.website,
});

const SCHEMAS = {
  contact: contactSchema,
  volunteer: volunteerSchema,
  partner: partnerSchema,
  newsletter: newsletterSchema,
};

const recent = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

function rateLimit(ip) {
  const now = Date.now();
  const entry = recent.get(ip);
  if (!entry || now - entry.first > WINDOW_MS) {
    recent.set(ip, { first: now, count: 1 });
    return;
  }
  entry.count += 1;
  if (entry.count > MAX_PER_WINDOW) {
    throw new HttpError(429, "Too many submissions. Please try again later.");
  }
}

function hashIp(ip) {
  return createHash("sha256")
    .update(`${ip}:${process.env.AUTH_SECRET || "ashray"}`)
    .digest("hex")
    .slice(0, 32);
}

const PUBLIC_MESSAGES = {
  contact: "Thank you — your message has been received.",
  volunteer: "Thank you — we will contact you about volunteering.",
  partner: "Thank you — our partnerships team will reach out.",
  newsletter: "You are subscribed.",
};

export default handle(async (req, res) => {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" }, { Allow: "POST" });
  }

  const [type] = pathSegments(req);
  const schema = SCHEMAS[type];
  if (!schema) throw new HttpError(404, "Unknown form");

  const ip = clientIp(req);
  rateLimit(ip);

  const result = schema.safeParse(await readJson(req));
  if (!result.success) {
    throw new HttpError(422, "Please check the form fields", z.flattenError(result.error));
  }

  const input = result.data;

  // Silently accept bot submissions that tripped the honeypot.
  if (input.website) return sendJson(res, 201, { ok: true, message: PUBLIC_MESSAGES[type] });

  const payload = { ...input };
  delete payload.website;

  const sql = db();
  await sql`
    insert into form_submissions (form_type, name, email, phone, subject, message,
      payload, ip_hash)
    values (${type}, ${input.name ?? null}, ${input.email ?? null},
      ${input.phone || null}, ${input.subject || null}, ${input.message || null},
      ${JSON.stringify(payload)}::jsonb, ${hashIp(ip)})
  `;

  // The database row is the source of truth. For volunteer applications,
  // mirror the submission to Google Sheets when the Web App URL is configured.
  let sheetSynced;
  if (type === "volunteer") {
    const sheetResult = await appendVolunteerToSheet(payload);
    sheetSynced = sheetResult.synced === true;
  }

  return sendJson(res, 201, {
    ok: true,
    message: PUBLIC_MESSAGES[type],
    ...(sheetSynced !== undefined ? { sheetSynced } : {}),
  });
});
