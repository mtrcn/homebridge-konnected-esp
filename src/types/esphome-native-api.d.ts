declare module "@2colors/esphome-native-api" {
  import { EventEmitter } from "events";

  export interface EspEntityConfig {
    key: number;
    objectId?: string;
    name?: string;
    uniqueId?: string;
    deviceClass?: string;
    /** 0 = none, 1 = config, 2 = diagnostic (ESPHome EntityCategory proto enum) */
    entityCategory?: number;
    isStatusBinarySensor?: boolean;
  }

  export interface EspEntityState {
    state: boolean;
  }

  export interface EspBinarySensor {
    type: "BinarySensor";
    config: EspEntityConfig;
    state?: EspEntityState;
    on(event: "state", listener: (state: EspEntityState) => void): this;
    off(event: "state", listener: (state: EspEntityState) => void): this;
  }

  export interface EspSwitch {
    type: "Switch";
    config: EspEntityConfig;
    state?: EspEntityState;
    setState(state: boolean): void;
    on(event: "state", listener: (state: EspEntityState) => void): this;
    off(event: "state", listener: (state: EspEntityState) => void): this;
  }

  export type EspEntity = EspBinarySensor | EspSwitch | { type: string; config: EspEntityConfig };

  export interface EspDeviceInfo {
    name: string;
    macAddress: string;
    esphomeVersion: string;
    model: string;
    manufacturer: string;
  }

  export interface ClientConfig {
    host: string;
    port?: number;
    encryptionKey?: string;
    clientInfo?: string;
    clearSession?: boolean;
    reconnect?: boolean;
    reconnectInterval?: number;
  }

  export class Client extends EventEmitter {
    constructor(config: ClientConfig);
    connect(): void;
    disconnect(): void;
    connected: boolean;
    initialized: boolean;
    deviceInfo?: EspDeviceInfo;
    entities: Record<number, EspEntity>;
    on(event: "newEntity", listener: (entity: EspEntity) => void): this;
    on(event: "deviceInfo", listener: (info: EspDeviceInfo) => void): this;
    on(event: "initialized", listener: () => void): this;
    on(event: "connected" | "disconnected", listener: () => void): this;
    on(event: "error", listener: (error: Error) => void): this;
  }
}
