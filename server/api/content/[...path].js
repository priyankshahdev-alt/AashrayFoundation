import {
  getContentVersion,
  getPublicPage,
  getPublicSettings,
  listPublicPages,
} from "../_lib/db.js";
import {
  HttpError,
  handle,
  methodNotAllowed,
  pathSegments,
  sendJson,
} from "../_lib/http.js";

function normalizeRoute(value) {
  let route = String(value || "/").trim();
  if (!route.startsWith("/")) route = `/${route}`;
  if (route.length > 1) route = route.replace(/\/+$/, "");
  return route || "/";
}

const CACHE = "public, s-maxage=30, stale-while-revalidate=300";

export default handle(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return methodNotAllowed(res, ["GET"]);
  }

  const [resource] = pathSegments(req);
  const cacheControl = req.query?.preview ? "no-store" : CACHE;

  if (!resource) {
    return sendJson(
      res,
      200,
      {
        service: "ashray-content",
        endpoints: [
          "GET /api/content/site",
          "GET /api/content/pages",
          "GET /api/content/page?route=/programs/education",
        ],
      },
      { "Cache-Control": "no-store" },
    );
  }

  if (resource === "site") {
    const [settings, version] = await Promise.all([
      getPublicSettings(),
      getContentVersion(),
    ]);
    return sendJson(res, 200, { settings, version }, { "Cache-Control": cacheControl });
  }

  if (resource === "pages") {
    return sendJson(res, 200, { pages: await listPublicPages() }, { "Cache-Control": cacheControl });
  }

  if (resource === "page") {
    const route = normalizeRoute(req.query?.route);
    const payload = await getPublicPage(route);
    if (!payload) throw new HttpError(404, `No published page at ${route}`);
    const version = await getContentVersion();
    return sendJson(res, 200, { ...payload, version }, { "Cache-Control": cacheControl });
  }

  throw new HttpError(404, "Unknown content endpoint");
});
