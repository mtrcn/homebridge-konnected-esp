import {
  API,
  Characteristic,
  DynamicPlatformPlugin,
  Logger,
  Logging,
  PlatformAccessory,
  PlatformConfig,
  Service,
  WithUUID,
} from "homebridge";
import {
  Client as EspClient,
  type EspBinarySensor,
  type EspDeviceInfo,
  type EspEntity,
  type EspSwitch,
} from "@2colors/esphome-native-api";
import { PLUGIN_IDENTIFIER, PLATFORM_NAME } from "./settings";
import type { KonnectedEspPlatformConfig } from "./types";
import { mapObjectId, resolveZoneType, ZONE_DEFINITIONS } from "./mapping";

export class KonnectedEspPlatform implements DynamicPlatformPlugin {
  public readonly Service: typeof Service;
  public readonly Characteristic: typeof Characteristic;

  private readonly accessories: PlatformAccessory[] = [];
  private readonly boundUuids = new Set<string>();
  private client?: EspClient;

  constructor(
    public readonly log: Logger | Logging,
    private readonly config: KonnectedEspPlatformConfig & PlatformConfig,
    private readonly api: API,
  ) {
    this.Service = api.hap.Service;
    this.Characteristic = api.hap.Characteristic;

    if (!config.host) {
      log.error("%s: 'host' is required in the platform config", config.name ?? PLATFORM_NAME);
      return;
    }

    api.on("didFinishLaunching", () => this.connect());
    api.on("shutdown", () => this.client?.disconnect());
  }

  configureAccessory(accessory: PlatformAccessory): void {
    this.accessories.push(accessory);
  }

  private connect(): void {
    const { host, port, encryptionKey } = this.config;
    this.client = new EspClient({
      host,
      port: port ?? 6053,
      encryptionKey: encryptionKey || undefined,
      clearSession: false,
      clientInfo: PLUGIN_IDENTIFIER,
    });

    this.client
      .on("deviceInfo", (info: EspDeviceInfo) => {
        this.log.info("Connected to %s (ESPHome %s, model %s)", info.name, info.esphomeVersion, info.model || "unknown");
      })
      .on("newEntity", (entity: EspEntity) => this.handleEntity(entity))
      .on("initialized", () => this.pruneStaleAccessories())
      .on("disconnected", () => this.log.warn("Disconnected from %s, will retry", host))
      .on("error", (error: Error) => this.log.warn("ESPHome client: %s", error.message ?? error));

    this.client.connect();
  }

  private handleEntity(entity: EspEntity): void {
    // skip ESPHome diagnostic/config entities (Device ID, IP Address, Restart, ...)
    // and the built-in connection status sensor — never alarm zones or outputs
    if ((entity.config.entityCategory ?? 0) !== 0 || entity.config.isStatusBinarySensor) {
      this.log.debug("Skipping %s '%s' (diagnostic entity)", entity.type, entity.config.name);
      return;
    }
    this.log.info(
      "Discovered %s '%s' (object_id=%s key=%s device_class=%s)",
      entity.type, entity.config.name, entity.config.objectId, entity.config.key, entity.config.deviceClass ?? "-",
    );
    // object_id arrives empty on some firmwares; the name carries the zone number then
    const objectId = entity.config.objectId || entity.config.name || String(entity.config.key);
    if (this.config.exclude?.includes(entity.config.name ?? "") || this.config.exclude?.includes(objectId)) {
      this.log.info("Excluding %s '%s' per config", entity.type, entity.config.name);
      return;
    }
    const mapping = mapObjectId(entity.type, objectId);
    if (!mapping) {
      this.log.debug("Ignoring %s entity '%s'", entity.type, objectId);
      return;
    }
    if (mapping.kind === "switch") {
      this.handleOutput(entity as EspSwitch);
    } else {
      this.handleZone(entity as EspBinarySensor, mapping.zone);
    }
  }

  private accessoryFor(entity: EspBinarySensor | EspSwitch): PlatformAccessory {
    // key is the protocol's per-entity unique id (assigned at firmware compile time,
    // stable across reboots); object_id/name can be empty or duplicated on the wire
    const uuid = this.api.hap.uuid.generate(`${this.config.host}:${entity.config.key}`);
    const displayName = entity.config.name || entity.config.objectId || `Zone ${entity.config.key}`;

    let accessory = this.accessories.find((a) => a.UUID === uuid);
    if (!accessory) {
      accessory = new this.api.platformAccessory(displayName, uuid);
      accessory
        .getService(this.Service.AccessoryInformation)!
        .setCharacteristic(this.Characteristic.Manufacturer, "Konnected")
        .setCharacteristic(this.Characteristic.Model, "ESPHome");
      this.api.registerPlatformAccessories(PLUGIN_IDENTIFIER, PLATFORM_NAME, [accessory]);
      this.accessories.push(accessory);
    }
    this.boundUuids.add(uuid);
    return accessory;
  }

  private handleZone(entity: EspBinarySensor, zone: number): void {
    const zoneType = resolveZoneType(entity.config, this.config.defaultZoneType);
    const def = ZONE_DEFINITIONS[zoneType];
    const accessory = this.accessoryFor(entity);
    const displayName = accessory.displayName;

    const ServiceClass = (this.Service as unknown as Record<string, WithUUID<typeof Service> & { new (displayName: string): Service }>)[
      def.service
    ];
    const service = accessory.getService(ServiceClass) ?? accessory.addService(ServiceClass, displayName);

    const CharacteristicClass = (this.Characteristic as unknown as Record<string, WithUUID<new () => Characteristic>>)[
      def.characteristic
    ];
    const characteristic = service.getCharacteristic(CharacteristicClass)!;
    const toValue = (state: { state: boolean }) => (state.state ? def.activeValue : def.inactiveValue);

    if (entity.state) characteristic.updateValue(toValue(entity.state));
    // ESPHome replays every entity's current state on reconnect; only push/log real changes
    let last = entity.state?.state;
    entity.on("state", (state) => {
      if (state.state === last) return;
      last = state.state;
      characteristic.updateValue(toValue(state));
      this.log.info("Zone %d ('%s') %s", zone, displayName, state.state ? "TRIGGERED" : "normal");
    });
    this.log.info("Zone %d ('%s') exposed as %s sensor", zone, displayName, zoneType);
  }

  private handleOutput(entity: EspSwitch): void {
    const accessory = this.accessoryFor(entity);
    const displayName = accessory.displayName;

    const service = accessory.getService(this.Service.Switch) ?? accessory.addService(this.Service.Switch, displayName);
    service
      .getCharacteristic(this.Characteristic.On)
      .onGet(() => entity.state?.state ?? false)
      .onSet((value) => entity.setState(!!value));

    if (entity.state) service.updateCharacteristic(this.Characteristic.On, entity.state.state);
    let last = entity.state?.state;
    entity.on("state", (state) => {
      if (state.state === last) return;
      last = state.state;
      service.updateCharacteristic(this.Characteristic.On, state.state);
      this.log.info("Output '%s' %s", displayName, state.state ? "on" : "off");
    });
    this.log.info("Output '%s' exposed as switch", displayName);
  }

  private pruneStaleAccessories(): void {
    const stale = this.accessories.filter((a) => !this.boundUuids.has(a.UUID));
    if (stale.length === 0) return;
    this.api.unregisterPlatformAccessories(PLUGIN_IDENTIFIER, PLATFORM_NAME, stale);
    for (const accessory of stale) {
      this.accessories.splice(this.accessories.indexOf(accessory), 1);
      this.log.info("Removed stale accessory '%s' (entity no longer reported by device)", accessory.displayName);
    }
  }
}
