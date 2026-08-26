import type { API } from "homebridge";
import { PLATFORM_NAME, PLUGIN_IDENTIFIER } from "./settings";
import { KonnectedEspPlatform } from "./platform";

export default (api: API): void => {
  api.registerPlatform(PLUGIN_IDENTIFIER, PLATFORM_NAME, KonnectedEspPlatform);
};
