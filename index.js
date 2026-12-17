import regions from "./data/taiwan_night_markets.json";

const markets = regions.flatMap(({ Region = "", Cities = [] }) =>
  Cities.flatMap(({ City = "", NightMarkets = [] }) =>
    NightMarkets.map(market => ({ ...market, Region, City }))
  )
);
const marketJson = JSON.stringify(markets);

const routes = new Set(["/api/health", "/api/night-markets", "/api/county-geo"]);
const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!routes.has(url.pathname)) {
      return Response.json({ message: "Not found" }, { status: 404, headers });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...headers,
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        },
      });
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      return Response.json({ message: "Method not allowed" }, {
        status: 405, headers: { ...headers, Allow: "GET, HEAD, OPTIONS" },
      });
    }

    let body;
    switch (url.pathname) {
      case "/api/health":
        body = JSON.stringify({ ok: true, timestamp: new Date().toISOString() });
        break;
      case "/api/night-markets":
        body = marketJson;
        break;
      case "/api/county-geo": {
        const asset = await env.ASSETS.fetch(new URL("/COUNTY_MOI_DISPLAY.json", url));
        if (!asset.ok) {
          return Response.json({ message: "Map data unavailable" }, { status: 500, headers });
        }
        body = asset.body;
        break;
      }
    }
    return new Response(request.method === "HEAD" ? null : body, { headers });
  },
};
