export type ZoneType = "contact" | "motion" | "leak" | "smoke" | "gas" | "co";

export type EntityMapping = { kind: "contact"; zone: number } | { kind: "switch" };

/**
 * Classifies an ESPHome entity by component type and object id.
 * Binary sensors are alarm zones, switches are outputs; everything
 * else (sensors, climate, ...) is ignored. Returns null for ignored types.
 */
export function mapObjectId(type: string, objectId: string): EntityMapping | null {
  if (type === "Switch") return { kind: "switch" };
  if (type === "BinarySensor") return { kind: "contact", zone: trailingNumber(objectId) };
  return null;
}

function trailingNumber(id: string): number {
  const match = /(\d+)\s*$/.exec(id);
  return match ? Number(match[1]) : 0;
}

export interface ZoneDefinition {
  /** HAP Service name */
  service: string;
  /** HAP Characteristic name on that service */
  characteristic: string;
  /** characteristic value when the zone is triggered (circuit open / active) */
  activeValue: number;
  /** characteristic value when the zone is normal (circuit closed / inactive) */
  inactiveValue: number;
}

export const ZONE_DEFINITIONS: Record<ZoneType, ZoneDefinition> = {
  contact: { service: "ContactSensor", characteristic: "ContactSensorState", activeValue: 1, inactiveValue: 0 },
  motion: { service: "MotionSensor", characteristic: "MotionDetected", activeValue: 1, inactiveValue: 0 },
  leak: { service: "LeakSensor", characteristic: "LeakDetected", activeValue: 1, inactiveValue: 0 },
  smoke: { service: "SmokeSensor", characteristic: "SmokeDetected", activeValue: 1, inactiveValue: 0 },
  // HomeKit has no natural-gas sensor; expose as a smoke sensor
  gas: { service: "SmokeSensor", characteristic: "SmokeDetected", activeValue: 1, inactiveValue: 0 },
  co: { service: "CarbonMonoxideSensor", characteristic: "CarbonMonoxideDetected", activeValue: 1, inactiveValue: 0 },
};

const DEVICE_CLASS_MAP: Record<string, ZoneType> = {
  opening: "contact",
  door: "contact",
  window: "contact",
  garage_door: "contact",
  motion: "motion",
  occupancy: "motion",
  presence: "motion",
  moisture: "leak",
  smoke: "smoke",
  gas: "gas",
  carbon_monoxide: "co",
};

export function zoneTypeFromDeviceClass(deviceClass?: string): ZoneType | undefined {
  return deviceClass ? DEVICE_CLASS_MAP[deviceClass] : undefined;
}

/**
 * Zone type precedence: ESPHome device_class > defaultZoneType.
 */
export function resolveZoneType(
  entity: { deviceClass?: string },
  defaultType: ZoneType = "contact",
): ZoneType {
  return zoneTypeFromDeviceClass(entity.deviceClass) ?? defaultType;
}