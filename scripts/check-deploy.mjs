/**
 * Verifies that a deployment is serving the current code AND the API.
 *
 *   npm run check:deploy
 *   DEPLOY_URL=https://www.aflf.ngo npm run check:deploy
 */
import { readdirSync } from "node:fs";

const SITE = (process.env.DEPLOY_URL || "https://www.aflf.ngo").replace(/\/$/, "");

let failures = 0;

function check(name, ok, detail = "") {
  if (!ok) failures += 1;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

console.log(`\nChecking ${SITE}\n`);

// 1. Is the current frontend deployed?
let html = "";
try {
  html = await fetch(`${SITE}/admin`, { redirect: "follow" }).then((response) => response.text());
} catch (error) {
  check("site reachable", false, error.message);
}

const liveAsset = html.match(/assets\/[^"]+\.js/)?.[0] || "(none)";
const localAssets = readdirSync("client/dist/assets").filter((file) => file.endsWith(".js"));
const localAsset = localAssets.length ? `assets/${localAssets[0]}` : "(build missing)";

check("frontend deployed", liveAsset === localAsset, `live ${liveAsset} / local ${localAsset}`);

// 2. Is the API deployed?
try {
  const response = await fetch(`${SITE}/api/content/site`, { redirect: "follow" });
  const type = response.headers.get("content-type") || "";
  const body = await response.text();
  const isJson = type.includes("application/json");
  check("API returns JSON", response.ok && isJson, `${response.status} ${type.split(";")[0]}`);

  if (isJson) {
    check("database reachable", body.includes('"settings"'), body.slice(0, 60));
  } else {
    console.log("       (the API path is serving the website HTML instead)");
  }
} catch (error) {
  check("API reachable", false, error.message);
}

console.log(
  failures === 0
    ? "\nDeployment looks good.\n"
    : `\n${failures} problem(s). Redeploy the repository root (not client/dist) with "npx vercel --prod".\n`,
);

process.exitCode = failures ? 1 : 0;
