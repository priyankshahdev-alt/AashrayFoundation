# Google Sheet sync for volunteer applications

The volunteer form saves every application to the website's Postgres database,
and mirrors it to the Google Sheet (`AFLF - Contact Us`) through an Apps Script
Web App.

## 1. Add the Apps Script to the sheet

1. Open the spreadsheet in Google Sheets.
2. Go to **Extensions → Apps Script**.
3. Delete the default `myFunction()` code and paste the full contents of
   [`google-sheets-volunteer.gs`](./google-sheets-volunteer.gs).
4. In the script, change `SHARED_SECRET` to a long random string. Keep a copy;
   you need the same value in step 4.
5. Click **Save** (or press `Ctrl+S`).

The script writes to the tab named `SHEET_NAME` — currently **`Sheet1`**, which
is blank in the shared spreadsheet. On first use it adds the headers, styling,
filter, wrapping and a Status dropdown automatically. If you want a different
tab, change `SHEET_NAME` before deploying.

> If you pasted the script into a standalone Apps Script project instead of
> opening it from **Extensions → Apps Script**, paste the spreadsheet ID from
> its URL into `SPREADSHEET_ID` in the script as well.

## 2. Deploy the script as a Web App

1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Description:** `Ashray volunteer form to Sheet`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy**, then **Authorize access** and allow the script to edit the
   spreadsheet.
5. Copy the **Web app URL**. It ends in `/exec`.
6. Open that URL in a browser tab. You should see:
   `{"ok":true,"service":"ashray-volunteer-sheet"}`

> Re-deploy (Manage deployments → edit → Version: New version) whenever you
> change the script code. The `/exec` URL stays the same.

## 3. Optional: check the sheet first

In the Apps Script editor, select `setupSheet` from the function dropdown and
click **Run** once. This creates the headers and formatting on `Sheet1` without
adding a sample row.

## 4. Connect the website

Add these two environment variables:

```env
GOOGLE_SHEET_WEB_APP_URL="https://script.google.com/macros/s/PASTE_YOUR_DEPLOYMENT_ID/exec"
GOOGLE_SHEET_SHARED_SECRET="THE_SAME_SECRET_YOU_SET_IN_THE_SCRIPT"
```

- **Local:** add them to `.env.local`, then restart `npm run dev`.
- **Production (Vercel):** Project → Settings → Environment Variables, add both
  for Production (and Preview if needed), then redeploy.

No frontend change is required. The server posts to Apps Script from the API,
so the Web App URL and secret are never exposed in the browser.

## What gets saved

Each volunteer submission appends one row to `Sheet1`:

| Column | Content |
| --- | --- |
| A | Submitted At |
| B | Full Name |
| C | Email |
| D | Mobile Number |
| E | City / Station |
| F | Age |
| G | Profession |
| H | Area of Interest |
| I | Total Hours |
| J | Start Date |
| K | Time Slot |
| L | Why They Want to Join |
| M | Status (defaults to `New`) |
| N | Notes |
| O | College Name (student applications) |
| P | Course (student applications) |
| Q | Division (student applications) |

The script upgrades the earlier 14-column layout automatically: the first time
the updated script runs, it adds **College Name**, **Course** and **Division** at
the end of row 1 without disturbing existing rows.

## How it behaves

- The database insert happens first; the Google Sheet sync runs right after.
- If Google is temporarily unavailable, the submission is still saved in
  Postgres/admin Inbox and the failure is logged in the server logs
  (`[google-sheet] Volunteer sync failed`).
- The API response includes `"sheetSynced": true` when the row was written.
- The shared secret must match on both sides, otherwise the script returns
  `{"ok":false,"error":"Unauthorized"}` and the server logs the failure.
- If `Sheet1` already has unrelated content in row 1, the script refuses to
  overwrite it and returns an error. Use a blank tab or change `SHEET_NAME`.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Browser shows a Google sign-in or "Sorry, unable to open the file" when opening the `/exec` URL | Deploy again with **Who has access: Anyone**. |
| Server log says `Unauthorized` | `GOOGLE_SHEET_SHARED_SECRET` and `SHARED_SECRET` in the script do not match. Redeploy after changing the script. |
| Server log says `Google Sheet responded with 404` | Use the `/exec` URL, not the editor URL or `/dev`. |
| Rows do not appear after a form submission | Confirm `GOOGLE_SHEET_WEB_APP_URL` is set in the environment actually running the API, restart/redeploy, then submit again. |
| Script error about row 1 | `Sheet1` already contains different headers/content. Clear it or change `SHEET_NAME`. |
