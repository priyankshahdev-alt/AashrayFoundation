/**
 * Frontend helpers for the content API.
 *
 * In development Vite proxies /api to the local API server (port 8787), so
 * relative URLs work the same locally and on Vercel.
 *
 * Set VITE_API_BASE only if the API is hosted on another origin.
 */

const BASE = import.meta.env.VITE_API_BASE ?? "";

export class ApiError extends Error {
  constructor(status, payload) {
    super(payload?.error || `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.details = payload?.details;
  }
}

async function request(path, { method = "GET", body, signal, headers = {}, timeout = 20000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const abort = () => controller.abort();
  if (signal) signal.addEventListener("abort", abort);

  try {
    const response = await fetch(`${BASE}${path}`, {
      method,
      signal: controller.signal,
      cache: "no-store",
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new ApiError(response.status || 502, {
        error: "The admin service is not available on this deployment.",
      });
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(response.status, payload);
    return payload;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new ApiError(408, { error: "The server took too long to respond." });
    }
    throw error;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", abort);
  }
}

/* -------------------------------------------------------------------------- */
/* Public content                                                            */
/* -------------------------------------------------------------------------- */

export const getSiteContent = (signal) => request("/api/content/site", { signal });

export const getPageList = (signal) => request("/api/content/pages", { signal });

export const getPageContent = (route, signal, preview = false) =>
  request(
    `/api/content/page?route=${encodeURIComponent(route)}${preview ? `&preview=${Date.now()}` : ""}`,
    { signal },
  );

export const submitForm = (type, body) =>
  request(`/api/forms/${type}`, { method: "POST", body });

/* -------------------------------------------------------------------------- */
/* Admin                                                                     */
/* -------------------------------------------------------------------------- */

export const adminLogin = (email, password) =>
  request("/api/admin/login", { method: "POST", body: { email, password } });

export const adminLogout = () => request("/api/admin/logout", { method: "POST", body: {} });

export const adminMe = (signal) => request("/api/admin/me", { signal });

export const adminBootstrap = (signal) => request("/api/admin/bootstrap", { signal });

export const adminListPages = (signal) => request("/api/admin/pages", { signal });

export const adminCreatePage = (payload) =>
  request("/api/admin/pages", { method: "POST", body: payload });

export const adminUpdatePage = (patch) =>
  request("/api/admin/pages", { method: "PATCH", body: patch });

export const adminDeletePage = (id) =>
  request(`/api/admin/pages?id=${id}`, { method: "DELETE" });

export const adminGetPage = ({ id, route }, signal) =>
  request(`/api/admin/page?${id ? `id=${id}` : `route=${encodeURIComponent(route)}`}`, { signal });

export const adminDuplicateSection = (id) =>
  request("/api/admin/sections/duplicate", { method: "POST", body: { id } });

export const adminDuplicateItem = (id) =>
  request("/api/admin/items/duplicate", { method: "POST", body: { id } });

export const adminPatchSection = (patch) =>
  request("/api/admin/sections", { method: "PATCH", body: patch });

export const adminCreateSection = (section) =>
  request("/api/admin/sections", { method: "POST", body: section });

export const adminDeleteSection = (id) =>
  request(`/api/admin/sections?id=${id}`, { method: "DELETE" });

export const adminReorderSections = (ids) =>
  request("/api/admin/sections/reorder", { method: "POST", body: { ids } });

export const adminCreateItem = (item) =>
  request("/api/admin/items", { method: "POST", body: item });

export const adminPatchItem = (patch) =>
  request("/api/admin/items", { method: "PATCH", body: patch });

export const adminDeleteItem = (id) =>
  request(`/api/admin/items?id=${id}`, { method: "DELETE" });

export const adminReorderItems = (ids) =>
  request("/api/admin/items/reorder", { method: "POST", body: { ids } });

export const adminListGalleries = (signal) => request("/api/admin/galleries", { signal });

export const adminListMedia = (params = {}, signal) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  ).toString();
  return request(`/api/admin/media${query ? `?${query}` : ""}`, { signal });
};

/**
 * Resize + compress an image in the browser before it goes to Cloudinary.
 * Returns the original file unchanged for PDFs, GIFs and SVGs.
 */
async function compressImage(file, { maxDimension = 2000, quality = 0.85 } = {}) {
  const skip =
    !file.type.startsWith("image/") ||
    file.type === "image/gif" ||
    file.type === "image/svg+xml";

  if (skip) {
    return { blob: file, name: file.name, type: file.type, width: null, height: null };
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return { blob: file, name: file.name, type: file.type, width: null, height: null };
  }

  const sourceWidth = bitmap.width;
  const sourceHeight = bitmap.height;
  const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
  if (typeof bitmap.close === "function") bitmap.close();

  // Keep the familiar format: PNG stays PNG (transparency), everything else
  // becomes a compressed JPEG. Cloudinary still serves WebP/AVIF via f_auto.
  const keepPng = file.type === "image/png";
  const outputType = keepPng ? "image/png" : "image/jpeg";
  const outputExt = keepPng ? "png" : "jpg";
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, outputType, quality));

  if (!blob || blob.size >= file.size) {
    return { blob: file, name: file.name, type: file.type, width: sourceWidth, height: sourceHeight };
  }

  return {
    blob,
    name: file.name.replace(/\.[^.]+$/, "") + "." + outputExt,
    type: outputType,
    width,
    height,
  };
}

/**
 * Upload an image/PDF to Cloudinary.
 * 1. compress in the browser
 * 2. ask the API for a signature
 * 3. POST straight to Cloudinary
 * 4. register the asset in Postgres
 */
export async function uploadToCloudinary(file) {
  const prepared = await compressImage(file);

  const sign = await request("/api/admin/media/sign", {
    method: "POST",
    body: { filename: prepared.name, contentType: prepared.type, size: prepared.blob.size },
  });

  const form = new FormData();
  form.append("file", prepared.blob, prepared.name);
  form.append("api_key", sign.apiKey);
  form.append("timestamp", String(sign.timestamp));
  form.append("signature", sign.signature);
  form.append("folder", sign.folder);

  const response = await fetch(sign.uploadUrl, { method: "POST", body: form });
  const uploaded = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(response.status, {
      error: uploaded?.error?.message || "Cloudinary upload failed",
    });
  }

  return { uploaded, prepared };
}

export async function uploadMedia(file, { alt, title } = {}) {
  const { uploaded, prepared } = await uploadToCloudinary(file);

  const { media } = await request("/api/admin/media/complete", {
    method: "POST",
    body: {
      public_id: uploaded.public_id,
      secure_url: uploaded.secure_url,
      format: uploaded.format,
      bytes: uploaded.bytes,
      resource_type: uploaded.resource_type,
      original_filename: uploaded.original_filename || file.name,
      width: uploaded.width ?? prepared.width,
      height: uploaded.height ?? prepared.height,
      alt: alt ?? null,
      title: title ?? file.name,
    },
  });

  return media;
}

/** Replace the file behind an existing media row, keeping its references. */
export async function replaceMediaFile(id, file) {
  const { uploaded, prepared } = await uploadToCloudinary(file);

  const { media } = await request("/api/admin/media/replace", {
    method: "POST",
    body: {
      id,
      public_id: uploaded.public_id,
      secure_url: uploaded.secure_url,
      format: uploaded.format,
      bytes: uploaded.bytes,
      resource_type: uploaded.resource_type,
      width: uploaded.width ?? prepared.width,
      height: uploaded.height ?? prepared.height,
    },
  });

  return media;
}

export const adminPatchMedia = (patch) =>
  request("/api/admin/media", { method: "PATCH", body: patch });

export const adminDeleteMedia = (id) =>
  request(`/api/admin/media?id=${id}`, { method: "DELETE" });

export const adminGetSettings = (signal) => request("/api/admin/settings", { signal });

export const adminSaveSettings = (items) =>
  request("/api/admin/settings", { method: "PUT", body: { items } });

export const adminListSubmissions = (params = {}, signal) => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  ).toString();
  return request(`/api/admin/submissions${query ? `?${query}` : ""}`, { signal });
};

export const adminUpdateSubmission = (id, status) =>
  request("/api/admin/submissions", { method: "PATCH", body: { id, status } });
