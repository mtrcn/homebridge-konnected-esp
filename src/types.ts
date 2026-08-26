import type { ZoneType } from "./mapping";

export interface KonnectedEspPlatformConfig {
  name?: string;
  host: string;
  port?: number;
  encryptionKey?: string;
  defaultZoneType?: ZoneType;
  /** entity names or object ids to ignore */
  exclude?: string[];
}
