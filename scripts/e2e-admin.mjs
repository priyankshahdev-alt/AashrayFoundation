/**
 * End-to-end check of the redesigned admin with the system Chrome.
 *
 * Prerequisites: npm run dev  (or dev:client + dev:api)
 *   npm run test:e2e
 */
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { rm } from "node:fs/promises";

const SITE = process.env.E2E_SITE || "http://localhost:5173";
const EMAIL = process.env.ADMIN_EMAIL || "ashray@admin.com";
const PASSWORD = process.env.ADMIN_SEED_PASSWORD || "ashray123";
const CHROME =
  process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

await sharp({
  create: { width: 800, height: 600, channels: 3, background: { r: 46, g: 44, b: 138 } },
})
  .png()
  .toFile("tmp-e2e-upload.png");
await sharp({
  create: { width: 640, height: 480, channels: 3, background: { r: 246, g: 183, b: 60 } },
})
  .png()
  .toFile("tmp-e2e-replace.png");

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000 });
await page.setDefaultTimeout(20000);

try {
  // 1. login ---------------------------------------------------------------
  await page.goto(`${SITE}/admin`, { waitUntil: "networkidle0", timeout: 45000 });
  await page.waitForSelector("#admin-email", { timeout: 20000 });
  check("login screen renders", true);

  await page.evaluate((email) => {
    const input = document.querySelector("#admin-email");
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    setter.call(input, email);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, EMAIL);
  await page.type("#admin-password", PASSWORD);
  await page.click('form button[type="submit"]');
  await page.waitForFunction(
    () => document.body.innerText.includes("Content overview") && document.body.innerText.includes("Recent changes"),
    { timeout: 25000 },
  );
  check("sign in succeeds", true);

  // 2. dashboard + activity ------------------------------------------------
  const dashText = (await page.evaluate(() => document.body.innerText)).toLowerCase();
  check(
    "dashboard shows overview, changes, pages and steps",
    ["recent changes", "pages", "publishing is three simple steps", "published sections"].every(
      (needle) => dashText.includes(needle),
    ),
  );

  await page.goto(`${SITE}/admin/activity`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => document.body.innerText.includes("Change history"));
  check("activity page renders", true);

  // 3. open the home hero section editor ------------------------------------
  const ids = await page.evaluate(async () => {
    const response = await fetch("/api/admin/overview", { credentials: "include" });
    const data = await response.json();
    const home = data.pages.find((entry) => entry.path === "/");
    const hero = home.sections.find((entry) => entry.type === "hero");
    return { pageId: home.id, sectionId: hero.id };
  });

  const editorUrl = `${SITE}/admin/pages/${ids.pageId}/sections/${ids.sectionId}`;
  await page.goto(editorUrl, { waitUntil: "networkidle0" });
  await page.waitForSelector("#field-eyebrow", { timeout: 20000 });
  check("section editor renders", true);

  await page.waitForFunction(
    () => {
      const frame = document.querySelector("iframe");
      return frame && frame.contentDocument && frame.contentDocument.body.innerText.length > 50;
    },
    { timeout: 45000 },
  );
  check("live preview is shown", true);

  const sidebarHas = await page.evaluate(
    () => document.querySelectorAll("aside a").length > 10,
  );
  check("sidebar lists page sections", sidebarHas);

  // 4. edit the hero eyebrow ------------------------------------------------
  const marker = `E2E ${Date.now()}`;
  await page.evaluate((value) => {
    const input = document.querySelector("#field-eyebrow");
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, marker);

  await page.waitForFunction(() => document.body.innerText.includes("Unsaved changes"), {
    timeout: 5000,
  });
  check("unsaved changes pill appears", true);

  await page.evaluate(() => {
    const button = [...document.querySelectorAll("button")].find(
      (entry) => entry.textContent.includes("Save & publish"),
    );
    button?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Section published"), {
    timeout: 30000,
  });
  await new Promise((resolve) => setTimeout(resolve, 800));

  // 5. verify on the public page -------------------------------------------
  await page.goto(`${SITE}/`, { waitUntil: "networkidle0", timeout: 45000 });
  await page.waitForSelector(".hero-badge", { timeout: 15000 });
  const heroText = await page.evaluate(
    () => document.querySelector(".hero-badge")?.textContent || "",
  );
  check("public page shows the edited value", heroText.includes(marker), heroText);

  // 6. revert ---------------------------------------------------------------
  await page.goto(editorUrl, { waitUntil: "networkidle0" });
  await page.waitForSelector("#field-eyebrow", { timeout: 20000 });
  await page.evaluate(() => {
    const input = document.querySelector("#field-eyebrow");
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    setter.call(input, "Empowering Lives Since 2022");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    const button = [...document.querySelectorAll("button")].find(
      (entry) => entry.textContent.includes("Save & publish"),
    );
    button?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Section published"), {
    timeout: 30000,
  });
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // 7. version history ------------------------------------------------------
  const versionText = await page.evaluate(() => document.body.innerText);
  check("version history lists saves", versionText.includes("Version history") && versionText.includes("Current"));

  // 8. media library: upload -> Cloudinary -> gallery -> replace -> delete --
  await page.goto(`${SITE}/admin/media`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => document.body.innerText.includes("Media library"));
  await page.waitForSelector('input[type="file"]', { timeout: 15000 });
  check("media library renders", true);

  const fileInput = await page.$('input[type="file"]');
  await fileInput.uploadFile("tmp-e2e-upload.png");

  await page.waitForFunction(
    () =>
      [...document.querySelectorAll("p")].some((node) =>
        node.textContent.includes("tmp-e2e-upload"),
      ),
    { timeout: 60000 },
  );

  const cloudUrl = await page.evaluate(() => {
    const card = [...document.querySelectorAll("div")].find(
      (node) =>
        node.className &&
        typeof node.className === "string" &&
        node.className.includes("rounded-[18px]") &&
        node.textContent.includes("tmp-e2e-upload"),
    );
    return card?.querySelector("img")?.src || "";
  });
  check("upload reaches Cloudinary", cloudUrl.includes("res.cloudinary.com"), cloudUrl.slice(0, 70));

  const delivered = await page.evaluate(async (url) => {
    const response = await fetch(url, { method: "HEAD" });
    return response.status;
  }, cloudUrl);
  check("Cloudinary delivery responds", delivered === 200, `HTTP ${delivered}`);

  await page.evaluate(() => {
    const card = [...document.querySelectorAll("div")].find(
      (node) =>
        node.className &&
        typeof node.className === "string" &&
        node.className.includes("rounded-[18px]") &&
        node.textContent.includes("tmp-e2e-upload"),
    );
    [...card.querySelectorAll("button")].find((b) => b.textContent.trim() === "Gallery")?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Add this photo to a gallery"), {
    timeout: 10000,
  });
  const albumCount = await page.evaluate(
    () =>
      [...document.querySelectorAll("button")].filter((b) =>
        b.textContent.includes("photos") || b.textContent.includes("photo"),
      ).length,
  );
  check("media can be added to a gallery", albumCount > 0, `${albumCount} albums`);
  await page.keyboard.press("Escape");
  await new Promise((resolve) => setTimeout(resolve, 500));

  await page.evaluate(() => {
    const card = [...document.querySelectorAll("div")].find(
      (node) =>
        node.className &&
        typeof node.className === "string" &&
        node.className.includes("rounded-[18px]") &&
        node.textContent.includes("tmp-e2e-upload"),
    );
    [...card.querySelectorAll("button")].find((b) => b.textContent.trim() === "Details")?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Replace image"), {
    timeout: 10000,
  });
  check("media details can replace the image", true);

  const beforeUrl = await page.evaluate(() => {
    const modals = [...document.querySelectorAll(".fixed.inset-0")];
    const modal = modals[modals.length - 1];
    return modal?.querySelector("img")?.src || "";
  });
  const replaceHandle = await page.evaluateHandle(() => {
    const modals = [...document.querySelectorAll(".fixed.inset-0")];
    const modal = modals[modals.length - 1];
    const inputs = modal ? [...modal.querySelectorAll('input[type="file"]')] : [];
    return inputs[inputs.length - 1] || null;
  });
  const replaceEl = replaceHandle.asElement();
  if (!replaceEl) throw new Error("Replace image input not found");
  await replaceEl.uploadFile("tmp-e2e-replace.png");
  await page.waitForFunction(
    (oldUrl) => {
      const modals = [...document.querySelectorAll(".fixed.inset-0")];
      const modal = modals[modals.length - 1];
      const img = modal?.querySelector("img");
      return img && img.src && img.src !== oldUrl;
    },
    { timeout: 45000 },
    beforeUrl,
  );
  check("media image is replaced", true);

  await page.evaluate(() => {
    const button = [...document.querySelectorAll("button")].find(
      (entry) => entry.textContent.trim() === "Delete image",
    );
    button?.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes("Delete this image?"), {
    timeout: 10000,
  });
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")].filter(
      (entry) => entry.textContent.trim() === "Delete image",
    );
    buttons[buttons.length - 1]?.click();
  });
  await page.waitForFunction(
    () =>
      ![...document.querySelectorAll("p")].some((node) =>
        node.textContent.includes("tmp-e2e-upload"),
      ),
    { timeout: 15000 },
  );
  check("media delete completes", true);

  // 9. settings + inbox -----------------------------------------------------
  await page.goto(`${SITE}/admin/settings`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => document.body.innerText.includes("Organisation details"), {
    timeout: 20000,
  });
  const jsonEditors = await page.evaluate(
    () => document.querySelectorAll("textarea.font-mono").length,
  );
  check("settings uses forms, not JSON", jsonEditors === 0, `${jsonEditors} JSON editors`);

  await page.goto(`${SITE}/admin/inbox`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => document.body.innerText.includes("Form submissions"), {
    timeout: 20000,
  });
  check("inbox renders", true);
} finally {
  await browser.close();
  await rm("tmp-e2e-upload.png", { force: true });
  await rm("tmp-e2e-replace.png", { force: true });
}

const failures = results.filter((result) => !result.ok).length;
console.log(`\n${results.length} checks, ${failures} failures`);
process.exitCode = failures ? 1 : 0;
