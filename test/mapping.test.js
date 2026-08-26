const { mapObjectId } = require("../dist/mapping.js");
const assert = require("node:assert");
const { test } = require("node:test");

test("zone object ids map to contact sensors", () => {
  for (const id of ["zone_1", "Zone 1", "zone-1", "z1", "ZONE_12", "z 3"]) {
    assert.deepStrictEqual(mapObjectId("BinarySensor", id), { kind: "contact", zone: Number(/\d+/.exec(id)[0]) });
  }
});

test("non-zone binary sensors still map to contact sensors", () => {
  assert.deepStrictEqual(mapObjectId("BinarySensor", "beeper"), { kind: "contact", zone: 0 });
});

test("switches map to switches", () => {
  assert.deepStrictEqual(mapObjectId("Switch", "output_1"), { kind: "switch" });
});

test("sensors are ignored", () => {
  assert.strictEqual(mapObjectId("Sensor", "temp_1", "°C"), null);
  assert.strictEqual(mapObjectId("Sensor", "volts", "V"), null);
});
