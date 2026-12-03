import { isAndroid } from "../android/bridge";

export const isWeb = import.meta.env.MODE === "web";
export const usesMobileUi = isAndroid || isWeb;
