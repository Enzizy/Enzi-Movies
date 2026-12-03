import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DOWNLOADS_CACHE, DOWNLOAD_PATH } from "./downloads.js";

const iconName = "enzi-movies.png";
const manifestName = "manifest.webmanifest";
const manifest = JSON.stringify({
  id: "/",
  name: "Enzi Movies",
  short_name: "Enzi Movies",
  start_url: "/",
  scope: "/",
  display: "standalone",
  theme_color: "#141414",
  background_color: "#141414",
  icons: [{ src: `/${iconName}`, sizes: "1254x1254", type: "image/png" }],
});

export function webApp() {
  const icon = readFileSync(new URL("../../android/app/src/main/res/drawable-nodpi/enzi_movies.png", import.meta.url));
  const worker = readFileSync(new URL("./service-worker.js", import.meta.url), "utf8");

  return {
    name: "enzi-movies-web-app",
    transformIndexHtml(html) {
      return {
        html: html.replace("<title>Streambert</title>", "<title>Enzi Movies</title>")
          .replace('content="width=device-width, initial-scale=1.0"', 'content="width=device-width, initial-scale=1.0, viewport-fit=cover"')
          .replace('type="image/svg+xml" href="/logo.svg"', `type="image/png" href="/${iconName}"`),
        tags: [
          { tag: "link", attrs: { rel: "manifest", href: `/${manifestName}` } },
          { tag: "link", attrs: { rel: "apple-touch-icon", href: `/${iconName}` } },
          { tag: "meta", attrs: { name: "theme-color", content: "#141414" } },
        ],
      };
    },
    configureServer(server) {
      server.middlewares.use(`/${manifestName}`, (_request, response) => {
        response.setHeader("Content-Type", "application/manifest+json");
        response.end(manifest);
      });
      server.middlewares.use(`/${iconName}`, (_request, response) => {
        response.setHeader("Content-Type", "image/png");
        response.end(icon);
      });
    },
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        this.emitFile({ type: "asset", fileName: manifestName, source: manifest });
        if (!bundle[iconName]) this.emitFile({ type: "asset", fileName: iconName, source: icon });
        const paths = [...new Set(["index.html", manifestName, iconName, ...Object.keys(bundle)])]
          .filter((name) => !name.endsWith(".map")).sort();
        const assets = paths.map((name) => `/${name}`);
        const storageConfig = `const DOWNLOADS_CACHE = ${JSON.stringify(DOWNLOADS_CACHE)};\nconst DOWNLOAD_PATH = ${JSON.stringify(DOWNLOAD_PATH)};`;
        const version = createHash("sha256").update(worker).update(storageConfig).update(manifest).update(icon);
        for (const name of paths) {
          const asset = bundle[name];
          if (asset) version.update(name).update(asset.type === "asset" ? asset.source : asset.code);
        }
        this.emitFile({
          type: "asset",
          fileName: "web-sw.js",
          source: `const VERSION = ${JSON.stringify(version.digest("hex").slice(0, 16))};\nconst ASSETS = ${JSON.stringify(assets)};\n${storageConfig}\n${worker}`,
        });
      },
    },
  };
}
