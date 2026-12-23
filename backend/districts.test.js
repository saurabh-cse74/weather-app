import test from "node:test";
import assert from "node:assert/strict";
import districts from "./districts.js";

test("75 distinct, addressable UP forecast points", () => {
  assert.equal(districts.length, 75);
  assert.equal(new Set(districts.map((d) => d.id)).size, 75);
  assert.equal(
    new Set(districts.map((d) => [d.lat, d.lon].join(","))).size,
    75,
  );
  for (const d of districts) {
    assert.match(d.id, /^[a-z]+(-[a-z]+)*$/);
    assert.ok(
      d.town && d.lat > 23.8 && d.lat < 30.5 && d.lon > 77 && d.lon < 84.7,
      d.name,
    );
  }
});
test("default district and alternate names", () => {
  assert.ok(districts.some((d) => d.id === "lucknow"));
  assert.match(districts.find((d) => d.id === "varanasi").aliases, /Banaras/);
  assert.equal(
    districts.find((d) => d.town === "Greater Noida").id,
    "gautam-buddha-nagar",
  );
});
