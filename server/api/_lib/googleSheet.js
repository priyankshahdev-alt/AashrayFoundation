/**
 * Optional Google Sheets sync for volunteer applications.
 *
 * The website still stores every submission in Postgres. When
 * GOOGLE_SHEET_WEB_APP_URL is configured, the same application is also
 * appended to the Google Sheet through the Apps Script in
 * docs/google-sheets-volunteer.gs.
 *
 * Sync failures are logged but do not fail the visitor's submission, so a
 * Google outage never loses a form entry.
 */

const SYNC_TIMEOUT_MS = 12000;

export function isGoogleSheetEnabled() {
  return Boolean(process.env.GOOGLE_SHEET_WEB_APP_URL?.trim());
}

export async function appendVolunteerToSheet(payload) {
  const url = process.env.GOOGLE_SHEET_WEB_APP_URL?.trim();
  if (!url) return { synced: false, skipped: true };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "POST",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        // text/plain avoids a CORS preflight and is read from e.postData.contents
        // by the Apps Script doPost(e) handler.
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        ...payload,
        secret: process.env.GOOGLE_SHEET_SHARED_SECRET || "",
        submittedAt: new Date().toISOString(),
      }),
    });

    const text = await response.text();
    let result = null;
    try {
      result = text ? JSON.parse(text) : null;
    } catch {
      result = null;
    }

    if (!response.ok || !result?.ok) {
      console.error(
        "[google-sheet] Volunteer sync failed:",
        response.status,
        result?.error || text.slice(0, 300),
      );
      return {
        synced: false,
        error: result?.error || `Google Sheet responded with ${response.status}`,
      };
    }

    return { synced: true, row: result.row };
  } catch (error) {
    const message =
      error?.name === "AbortError"
        ? "Google Sheet sync timed out"
        : error?.message || "Google Sheet sync failed";
    console.error("[google-sheet] Volunteer sync error:", message);
    return { synced: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}
