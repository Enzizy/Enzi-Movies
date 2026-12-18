import { isAndroid } from "./android/bridge";
import { isNativeIOS, isWeb } from "./utils/platform";
import React from "react";
import ReactDOM from "react-dom/client";
import "./i18n";
import App from "./App";
import "./styles/global.css";
import "./android/android.css";
import "./web/web.css";
import { appIcon, appName } from "./utils/branding";

if (isAndroid) {
  document.title = appName;
  const favicon = document.querySelector('link[rel="icon"]');
  favicon.href = appIcon;
  favicon.type = "image/png";
}

if (isWeb) {
  document.documentElement.dataset.platform = "web";
  if (!isNativeIOS && import.meta.env.PROD && "serviceWorker" in navigator) {
    void navigator.serviceWorker.register("/web-sw.js").catch(console.warn);
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
