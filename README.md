<p align="center">
  <a href="https://konnected.io" title="Konnected"><img alt="Konnected" src="branding/konnected.png" height="60"></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://esphome.io" title="ESPHome"><img alt="ESPHome" src="branding/esphome.svg" height="60"></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://homebridge.io" title="Homebridge"><img alt="Homebridge" src="branding/homebridge.svg" height="60"></a>
</p>

<span align="center">

# Homebridge Konnected (ESPHome)

[![npm Release](https://flat.badgen.net/npm/v/homebridge-konnected-esp?icon=npm)](https://www.npmjs.com/package/homebridge-konnected-esp) [![npm Download Total](https://flat.badgen.net/npm/dt/homebridge-konnected-esp?icon=npm)](https://www.npmjs.com/package/homebridge-konnected-esp)

[![Homebridge 2.x ready](https://flat.badgen.net/badge/homebridge/2.x%20ready/57277c)](https://github.com/homebridge/homebridge/releases) [![Apple HomeKit](https://flat.badgen.net/badge/apple/homekit/f89f1a?icon=apple)](https://www.apple.com/ios/home/) [![License: MIT](https://flat.badgen.net/badge/license/MIT/blue)](./LICENSE) [![Donate](https://flat.badgen.net/badge/donate/buy%20me%20a%20coffee/f69d5c?icon=heart)](https://buymeacoffee.com/mete)

</span>

> A [Homebridge](https://homebridge.io) plugin that exposes [Konnected alarm panels](https://konnected.io) flashed with [ESPHome](https://esphome.io) firmware to Apple HomeKit, speaking the **ESPHome native API** (port 6053) directly — no REST add-on, no cloud, no original Konnected firmware required.

## Supported Features

<div align="left">
  <b>Sensor Zones (ESPHome <code>binary_sensor</code>)</b>
  <ul>
    <li>Contact (door/window)</li>
    <li>Motion</li>
    <li>Water Leak</li>
    <li>Smoke</li>
    <li>Gas (exposed as smoke)</li>
    <li>Carbon Monoxide</li>
  </ul>
  <b>Outputs (ESPHome <code>switch</code>)</b>
  <ul>
    <li>Siren, strobe, beeper or any relay as a HomeKit switch</li>
  </ul>
  <b>Platform</b>
  <ul>
    <li>Auto-discovery of zones and outputs via the native API</li>
    <li>Diagnostic entities (Device ID, IP Address, Restart, ...) excluded automatically</li>
    <li>Optional per-entity exclusion list</li>
    <li>Automatic reconnect with state resync</li>
  </ul>
</div>

Zone sensor types are resolved by (in order): ESPHome `device_class` → the plugin's `defaultZoneType` setting.

## Installation

Install through the Homebridge UI by searching for **`homebridge-konnected-esp`** on the Plugins tab, or from the command line:

```sh
npm install -g homebridge-konnected-esp
```

Flash your Konnected panel with ESPHome firmware with the [native API enabled](https://esphome.io/components/api.html), then configure the plugin from the Homebridge UI's plugin settings screen (the configuration form is provided automatically).

## Configuration

| Setting | Default | Description |
|---|---|---|
| `host` | — | Hostname or IP of the panel (e.g. `192.168.4.88`) |
| `port` | `6053` | ESPHome native API port |
| `encryptionKey` | — | Base64 pre-shared key, if API encryption is enabled |
| `defaultZoneType` | `contact` | Sensor type for zones without an ESPHome `device_class` |
| `exclude` | — | Entity names or object ids to ignore |

Example `config.json`:

```json
{
  "platform": "KonnectedESP",
  "name": "Konnected",
  "host": "192.168.4.88",
  "port": 6053,
  "defaultZoneType": "motion",
  "exclude": ["Beeper"]
}
```

## Development

- `npm run build` / `npm run watch` — compile to `dist/`
- `npm test` — mapping unit tests
- F5 in VS Code — runs Homebridge with `--user-storage-path homebridge-test-config` and `--plugin-path .`, breakpoints work
- Edit `homebridge-test-config/config.json` for the panel host/key
- VS Code task "Clear Homebridge Accessory Cache" wipes cached accessories after changing how accessories are built

## Support

If this plugin saves you from something is valuable for you (time, effort, subscription fee, etc), consider buying me a coffee: [buymeacoffee.com/mete](https://buymeacoffee.com/mete).

## License

Released under the [MIT License](./LICENSE).
