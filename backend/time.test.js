import test from "node:test";
import assert from "node:assert/strict";
import { istDay, sameInterval, nearest, forecastURL } from "../weather.js";
import districts from "./districts.js";

test("IST midnight changes both day and cache period", () => {
  const t = Date.parse("2026-12-23T18:30:00Z");
  assert.equal(istDay(t - 1), "2026-12-23");
  assert.equal(istDay(t), "2026-12-24");
  assert.equal(sameInterval(t - 1, t), false);
  assert.equal(sameInterval(t, t + 899999), true);
});
test("each district resolves to its own representative town", () => {
  for (const d of districts)
    assert.equal(nearest(districts, d.lat, d.lon).id, d.id);
  const params = new URL(forecastURL({ lat: 25.31, lon: 82.98 })).searchParams;
  assert.equal(params.get("timezone"), "Asia/Kolkata");
  assert.equal(params.get("latitude"), "25.31");
  assert.equal(params.get("longitude"), "82.98");
});
