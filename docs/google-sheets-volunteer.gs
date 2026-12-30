/**
 * Ashray for Life Foundation — Volunteer applications → Google Sheets
 * ------------------------------------------------------------------
 * Bound Apps Script for the "AFLF - Contact Us" spreadsheet.
 *
 * SETUP
 * 1. Open the spreadsheet → Extensions → Apps Script.
 * 2. Replace the default code with this file.
 * 3. Set SHARED_SECRET below to a long random string. Use the same value as
 *    GOOGLE_SHEET_SHARED_SECRET in the website's environment variables.
 * 4. Save, then Deploy → New deployment → Web app.
 *      Execute as:      Me
 *      Who has access:  Anyone
 * 5. Copy the Web app URL (it ends with /exec) and set it as
 *    GOOGLE_SHEET_WEB_APP_URL in the website's environment variables.
 *
 * The script writes to the tab named by SHEET_NAME ("Sheet1"). If the tab is
 * blank it adds the header row, formatting, filters and a Status dropdown.
 * Rows are then appended automatically for every volunteer application.
 */

const SHEET_NAME = "Sheet1";

// Leave empty when this script is bound to the spreadsheet (opened through
// Extensions → Apps Script). For a standalone project, paste the spreadsheet
// ID from its URL here.
const SPREADSHEET_ID = "";

// Must match GOOGLE_SHEET_SHARED_SECRET on the server. Change this value.
const SHARED_SECRET = "REPLACE_WITH_A_LONG_RANDOM_SECRET";

const HEADERS = [
  "Submitted At",
  "Full Name",
  "Email",
  "Mobile Number",
  "City / Station",
  "Age",
  "Profession",
  "Area of Interest",
  "Total Hours",
  "Start Date",
  "Time Slot",
  "Why They Want to Join",
  "Status",
  "Notes",
  "College Name",
  "Course",
  "Division",
];

const COLUMN_WIDTHS = [
  170, 165, 215, 140, 155, 60, 130, 175, 95, 110, 185, 360, 110, 220, 190, 140, 120,
];

const STATUS_COLUMN = 13;
const STATUS_VALUES = ["New", "Contacted", "Scheduled", "Active", "Closed"];

// Number of columns in the earlier 14-column layout. Sheets created with that
// layout are upgraded in place by appending College Name, Course and Division.
const LEGACY_HEADER_COUNT = 14;

/** Simple health check: open /exec in a browser after deploying. */
function doGet() {
  return jsonResponse({ ok: true, service: "ashray-volunteer-sheet" });
}

/** Receives a volunteer application from the website and appends a row. */
function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    const data = parseRequest_(e);

    if (!SHARED_SECRET || data.secret !== SHARED_SECRET) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    // Honeypot: silently accept bot submissions without writing them.
    if (data.website) {
      return jsonResponse({ ok: true, skipped: true });
    }

    const missing = ["name", "email", "phone", "city"].filter((key) => !clean_(data[key]));
    if (missing.length) {
      return jsonResponse({ ok: false, error: "Missing required fields: " + missing.join(", ") });
    }

    lock.waitLock(30000);

    const sheet = ensureSheet_();
    const row = [
      new Date(),
      safeCell_(data.name),
      safeCell_(data.email),
      safeCell_(data.phone),
      safeCell_(data.city),
      numberOrText_(data.age),
      professionLabel_(data.profession),
      safeCell_(data.area),
      numberOrText_(data.totalHours),
      safeCell_(data.startDate),
      safeCell_(data.timeSlot),
      safeCell_(data.message),
      "New",
      "",
      safeCell_(data.collegeName),
      safeCell_(data.course),
      safeCell_(data.division),
    ];

    sheet.appendRow(row);
    const rowIndex = sheet.getLastRow();
    formatDataRow_(sheet, rowIndex);

    return jsonResponse({ ok: true, row: rowIndex });
  } catch (error) {
    return jsonResponse({
      ok: false,
      error: error && error.message ? error.message : String(error),
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (error) {
      // Lock was never acquired; nothing to release.
    }
  }
}

/** Run this once from the editor if you want to create/check the sheet first. */
function setupSheet() {
  const sheet = ensureSheet_();
  return "Ready: " + sheet.getName();
}

function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);
  throw new Error(
    "No spreadsheet found. Open the sheet and use Extensions → Apps Script, or set SPREADSHEET_ID.",
  );
}

function ensureSheet_() {
  const spreadsheet = getSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    initializeSheet_(sheet);
    return sheet;
  }

  const existingHeaders = sheet
    .getRange(1, 1, 1, HEADERS.length)
    .getDisplayValues()[0]
    .map((value) => String(value || "").trim());

  if (HEADERS.every((header, index) => existingHeaders[index] === header)) {
    return sheet;
  }

  // Upgrade a tab created by the earlier 14-column version of this script.
  // The new education columns are appended at the end, so old rows stay intact.
  const isLegacyLayout =
    LEGACY_HEADER_COUNT > 0 &&
    HEADERS.slice(0, LEGACY_HEADER_COUNT).every(
      (header, index) => existingHeaders[index] === header,
    ) &&
    existingHeaders.slice(LEGACY_HEADER_COUNT).every((value) => value === "");

  if (isLegacyLayout) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    initializeSheet_(sheet);
    return sheet;
  }

  throw new Error(
    'The "' +
      SHEET_NAME +
      '" tab already has different content in row 1. Use a blank tab or change SHEET_NAME in the script.',
  );
}

function initializeSheet_(sheet) {
  const header = sheet.getRange(1, 1, 1, HEADERS.length);
  header
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground("#2e2c8a")
    .setVerticalAlignment("middle")
    .setHorizontalAlignment("left");

  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 38);
  COLUMN_WIDTHS.forEach((width, index) => sheet.setColumnWidth(index + 1, width));

  const bodyRows = Math.max(sheet.getMaxRows() - 1, 1);
  sheet
    .getRange(2, 1, bodyRows, HEADERS.length)
    .setVerticalAlignment("top")
    .setHorizontalAlignment("left");

  sheet.getRange(2, 12, bodyRows, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  sheet.getRange(2, 14, bodyRows, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  const oldFilter = sheet.getFilter();
  if (oldFilter) oldFilter.remove();
  header.createFilter();

  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUS_VALUES, true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange(2, STATUS_COLUMN, bodyRows, 1).setDataValidation(statusRule);
}

function formatDataRow_(sheet, rowIndex) {
  sheet.getRange(rowIndex, 1).setNumberFormat("dd mmm yyyy, hh:mm am/pm");
  sheet
    .getRange(rowIndex, 1, 1, HEADERS.length)
    .setVerticalAlignment("top")
    .setHorizontalAlignment("left");
  sheet.getRange(rowIndex, 12).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  sheet.getRange(rowIndex, 14).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
}

function parseRequest_(e) {
  if (e && e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (error) {
      // Fall through to form parameters for urlencoded requests.
    }
  }
  return (e && e.parameter) || {};
}

function professionLabel_(value) {
  const key = clean_(value).toLowerCase();
  if (key === "student") return "Student";
  if (key === "working") return "Working Professional";
  return safeCell_(value);
}

function numberOrText_(value) {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  return Number.isFinite(number) ? number : safeCell_(value);
}

function clean_(value) {
  return value === null || value === undefined ? "" : String(value).trim();
}

// Prevent a text value from being treated as a formula when a coordinator
// opens the sheet (e.g. a message beginning with "=").
function safeCell_(value) {
  const text = clean_(value);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
