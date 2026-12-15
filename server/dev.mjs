import { createServer } from "node:http";
import apiHandler from "../api/index.js";
import { sendJson } from "./api/_lib/http.js";

/**
 * Local API server. Uses the same root adapter as Vercel, so what you test
 * locally is exactly what gets deployed.
 *
 *   npm run dev:api
 */
const PORT = Number(process.env.API_PORT || 8787);
const ALLOW_ORIGIN = process.env.PUBLIC_SITE_URL || "http://localhost:5173";

const server = createServer(async (req, res) => {
  const started = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  res.setHeader("Access-Control-Allow-Origin", ALLOW_ORIGIN);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  res.on("finish", () => {
    console.log(
      `${req.method} ${url.pathname}${url.search} -> ${res.statusCode} (${Date.now() - started}ms)`,
    );
  });

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const parts = url.pathname.split("/").filter(Boolean);

  if (parts[0] !== "api") {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  req.query = Object.fromEntries(url.searchParams);
  req.query.__path = parts.slice(1).join("/");

  try {
    await apiHandler(req, res);
  } catch (error) {
    console.error("[dev-api]", error);
    if (!res.headersSent) {
      sendJson(res, 500, { error: "Dev server error", message: error?.message });
    }
  }
});

server.listen(PORT, () => {
  console.log(`\n  Ashray API dev server  →  http://localhost:${PORT}/api/content/site\n`);
});
