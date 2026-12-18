import { isAndroid } from "../android/bridge";

export const isWeb = import.meta.env.MODE === "web";
export const isNativeIOS = isWeb && window.location.protocol === "enzi:" && window.location.hostname === "app";
export const usesMobileUi = isAndroid || isWeb;
