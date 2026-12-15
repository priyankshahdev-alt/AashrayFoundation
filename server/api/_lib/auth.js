import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";
import { env } from "./env.js";
import { HttpError } from "./http.js";

const scrypt = promisify(scryptCallback);

export const SESSION_COOKIE = "aflf_admin";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

let jwtKey;

function key() {
  if (!jwtKey) jwtKey = new TextEncoder().encode(env.authSecret);
  return jwtKey;
}

/* -------------------------------------------------------------------------- */
/* Passwords (scrypt, no native deps)                                         */
/* -------------------------------------------------------------------------- */

export async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64, SCRYPT);
  return [
    "scrypt",
    SCRYPT.N,
    SCRYPT.r,
    SCRYPT.p,
    salt.toString("base64"),
    derived.toString("base64"),
  ].join("$");
}

export async function verifyPassword(password, stored) {
  try {
    const [scheme, n, r, p, saltB64, hashB64] = String(stored).split("$");
    if (scheme !== "scrypt") return false;
    const salt = Buffer.from(saltB64, "base64");
    const expected = Buffer.from(hashB64, "base64");
    const derived = await scrypt(password, salt, expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      maxmem: SCRYPT.maxmem,
    });
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Sessions (signed JWT in an HttpOnly cookie)                                */
/* -------------------------------------------------------------------------- */

export async function createSessionToken(user) {
  return new SignJWT({ email: user.email, role: user.role || "admin" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

export async function readSessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(header = "") {
  const out = {};
  for (const part of String(header).split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    out[name] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

export function sessionCookie(token) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (env.isProduction || env.siteUrl.startsWith("https://")) parts.push("Secure");
  return parts.join("; ");
}

export function clearedSessionCookie() {
  const parts = [`${SESSION_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  if (env.isProduction || env.siteUrl.startsWith("https://")) parts.push("Secure");
  return parts.join("; ");
}

/** Returns the verified session payload or throws 401. */
export async function requireAdmin(req) {
  const token = parseCookies(req.headers.cookie || "")[SESSION_COOKIE];
  if (!token) throw new HttpError(401, "Not authenticated");
  const session = await readSessionToken(token);
  if (!session) throw new HttpError(401, "Session expired, please sign in again");
  return session;
}

/* -------------------------------------------------------------------------- */
/* Login throttling (per lambda instance; good enough for a single admin)     */
/* -------------------------------------------------------------------------- */

const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

export function checkLoginRate(ip) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.first > WINDOW_MS) {
    attempts.set(ip, { first: now, count: 1 });
    return;
  }
  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    throw new HttpError(429, "Too many sign-in attempts. Try again in 15 minutes.");
  }
}

export function resetLoginRate(ip) {
  attempts.delete(ip);
}
