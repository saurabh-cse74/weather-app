import express from "express";
import { MongoClient } from "mongodb";
import districts from "./districts.js";

const app = express();
const memory = new Map(),
  pending = new Map();
const mongo = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/upweather",
  { serverSelectionTimeoutMS: 2500 },
);
let cache;
async function connect() {
  try {
    await mongo.connect();
    const collection = mongo.db().collection("forecasts");
    await collection.createIndex({ saved: 1 }, { expireAfterSeconds: 10800 });
    cache = collection;
    console.log("MongoDB connected");
  } catch {
    console.warn("MongoDB unavailable, using memory. Retrying in 30 seconds.");
    setTimeout(connect, 30000).unref();
  }
}
if (!process.env.RENDER || process.env.MONGODB_URI) connect();
let retryAt = 0;
function forecastURL({ lat, lon }) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    timezone: "Asia/Kolkata",
    forecast_days: 7,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,surface_pressure,precipitation",
    hourly: "temperature_2m,precipitation_probability,weather_code,is_day",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max",
  });
  return "https://api.open-meteo.com/v1/forecast?" + params;
}
async function forecast({ id, lat, lon }) {
  let previous = memory.get(id);
  if (!previous && cache) {
    try {
      previous = await cache.findOne({ _id: id });
    } catch {
      console.warn("Cache read failed");
    }
  }
  if (previous && Date.now() - previous.saved < 600000)
    return { ...previous, status: "cached" };
  if (Date.now() < retryAt) {
    if (previous && Date.now() - previous.saved < 10800000)
      return { ...previous, status: "stale" };
    throw Error("Provider cooldown");
  }
  try {
    const response = await fetch(forecastURL({ lat, lon }), {
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 429) {
      const after = response.headers.get("retry-after");
      retryAt = Math.max(
        Date.now() + 600000,
        Number(after) > 0
          ? Date.now() + Number(after) * 1000
          : Date.parse(after) || 0,
      );
    }
    if (!response.ok) throw Error("Weather service " + response.status);
    const { current, hourly, daily } = await response.json();
    if (
      !Number.isFinite(current?.temperature_2m) ||
      daily?.time?.length !== 7 ||
      hourly?.time?.length < 168 ||
      !hourly?.time
    )
      throw Error("Incomplete forecast");
    const result = { _id: id, current, hourly, daily, saved: new Date() };
    memory.set(id, result);
    if (cache)
      try {
        await cache.replaceOne({ _id: id }, result, { upsert: true });
      } catch {
        console.warn("Cache write failed");
      }
    return { ...result, status: "fresh" };
  } catch (err) {
    console.warn(id, err.message);
    if (previous && Date.now() - previous.saved < 10800000)
      return { ...previous, status: "stale" };
    throw err;
  }
}
app.get("/api/districts", (_, res) => res.json(districts));
app.get("/api/health", async (_, res) => {
  let database = "memory";
  if (cache)
    try {
      await mongo.db().command({ ping: 1 });
      database = "mongodb";
    } catch {}
  res.json({ database, districts: districts.length });
});
app.get("/api/weather/:id", async (req, res) => {
  const district = districts.find((d) => d.id === req.params.id);
  if (!district) return res.status(404).json({ error: "Unknown district" });
  const { id } = district;
  if (!pending.has(id))
    pending.set(
      id,
      forecast(district).finally(() => pending.delete(id)),
    );
  try {
    res.set("Cache-Control", "no-store").json(await pending.get(id));
  } catch {
    if (req.query.direct === "2")
      return res
        .set("Cache-Control", "no-store")
        .json({ providerURL: forecastURL(district) });
    if (req.query.direct === "1")
      return res
        .set("Cache-Control", "no-store")
        .redirect(307, forecastURL(district));
    res
      .status(503)
      .json({ error: "Forecast unavailable. Please retry shortly." });
  }
});
app.use(express.static("dist"));
app.listen(process.env.PORT || 3000, () =>
  console.log("UPWeather listening on", process.env.PORT || 3000),
);
