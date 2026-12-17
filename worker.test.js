import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { unstable_dev } from "wrangler";

test("Worker serves the public API and hides the source files", async t => {
  const worker = await unstable_dev("index.js", { port: 0, experimental: { disableExperimentalWarning: true } });
  t.after(() => worker.stop());
  const origin = "https://example.pages.dev";
  const get = async path => {
    const res = await worker.fetch(path, { headers: { Origin: origin } });
    assert.equal(res.status, 200, path);
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    return res.json();
  };
  assert.equal((await get("/api/health")).ok, true);
  const regions = JSON.parse(await readFile("data/taiwan_night_markets.json", "utf8"));
  const expected = [];
  for (const { Region, Cities } of regions) {
    for (const { City, NightMarkets } of Cities) {
      for (const market of NightMarkets) expected.push({ ...market, Region, City });
    }
  }
  assert.deepEqual(await get("/api/night-markets"), expected);
  assert.deepEqual(await get("/api/county-geo"),
    JSON.parse(await readFile("data/COUNTY_MOI_DISPLAY.json", "utf8")));
  const preflight = await worker.fetch("/api/night-markets", {
    method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
  });
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get("access-control-allow-methods"), /GET/);
  assert.equal((await worker.fetch("/api/health", { method: "POST" })).status, 405);
  assert.equal((await worker.fetch("/COUNTY_MOI_DISPLAY.json")).status, 404);
  assert.equal((await worker.fetch("/api/missing")).status, 404);
});
