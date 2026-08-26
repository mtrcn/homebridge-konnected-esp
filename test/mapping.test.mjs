import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const { resolveZoneType, zoneTypeFromDeviceClass, ZONE_DEFINITIONS } = require("../dist/mapping.js");

const zone = (objectId, name, deviceClass) => ({ objectId, name, deviceClass });

test("device_class maps to zone type", () => {
  assert.equal(zoneTypeFromDeviceClass("opening"), "contact");
  assert.equal(zoneTypeFromDeviceClass("door"), "contact");
  assert.equal(zoneTypeFromDeviceClass("motion"), "motion");
  assert.equal(zoneTypeFromDeviceClass("moisture"), "leak");
  assert.equal(zoneTypeFromDeviceClass("carbon_monoxide"), "co");
  assert.equal(zoneTypeFromDeviceClass("something_custom"), undefined);
  assert.equal(zoneTypeFromDeviceClass(undefined), undefined);
});

test("zone type precedence: device_class > default", () => {
  assert.equal(resolveZoneType(zone("zone_1", "Zone 1", "motion")), "motion");
  assert.equal(resolveZoneType(zone("zone_1", "Zone 1", undefined), "leak"), "leak");
  assert.equal(resolveZoneType(zone("zone_1", "Zone 1", undefined)), "contact"); // default default
});

test("zone definitions use active/inactive values consistently", () => {
  for (const [type, def] of Object.entries(ZONE_DEFINITIONS)) {
    assert.equal(def.activeValue, 1, `${type} active`);
    assert.equal(def.inactiveValue, 0, `${type} inactive`);
  }
  assert.equal(ZONE_DEFINITIONS.contact.characteristic, "ContactSensorState");
  assert.equal(ZONE_DEFINITIONS.co.service, "CarbonMonoxideSensor");
});
