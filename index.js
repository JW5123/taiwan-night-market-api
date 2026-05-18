import express from "express";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DATA_DIR = path.join(import.meta.dirname, "data");

const PORT = Number(process.env.PORT ?? 5000);
const HOST = process.env.HOST ?? "0.0.0.0";

const jsonCache = new Map();
const app = express();

// JSON document flattening
const flattenNightMarketsData = (data = []) =>
  data.flatMap(({ Region = "", Cities = [] }) =>
    Cities.flatMap(({ City = "", NightMarkets = [] }) =>
      NightMarkets.map((market) => ({
        ...market,
        Region,
        City,
      }))
    )
  );

const readJsonFromDataDir = async (fileName) => {
  if (!jsonCache.has(fileName)) {
    const next = readFile(path.join(DATA_DIR, fileName), "utf8").then((raw) =>
      JSON.parse(raw)
    );
    jsonCache.set(fileName, next);
  }

  return jsonCache.get(fileName);
};

app.get("/api/night-markets", async (_req, res) => {
  try {
    const data = await readJsonFromDataDir("taiwan_night_markets.json");
    res.json(flattenNightMarketsData(data));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    res.status(500).json({ message });
  }
});

app.get("/api/county-geo", async (_req, res) => {
  try {
    const data = await readJsonFromDataDir("COUNTY_MOI_DISPLAY.json");
    res.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    res.status(500).json({ message });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.listen(PORT, HOST, () => {
  console.log(`Night market API server is running on http://${HOST}:${PORT}`);
});
