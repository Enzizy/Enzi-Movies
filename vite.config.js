import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { webApp } from "./src/web/build.js";

export default defineConfig(({ mode }) => {
  const isDist = process.env.ELECTRON_DIST === "1";
  const isAndroid = process.env.STREAMBERT_ANDROID === "1";
  const isWeb = mode === "web";
  return {
    plugins: [react(), isWeb && webApp()],
    base: isWeb ? "/" : "./",
    publicDir: isWeb ? false : undefined,
    define: { "import.meta.env.VITE_STREAMBERT_ANDROID": JSON.stringify(isAndroid ? "1" : "0") },
    build: {
      outDir: isWeb ? "dist-web" : "dist",
      minify: "terser",
      terserOptions: {
        compress: {
          drop_console: isDist,
          drop_debugger: isDist,
        },
      },
      rollupOptions: {
        output: {
          ...(isWeb && {
            assetFileNames: ({ names }) => names.includes("enzi_movies.png")
              ? "enzi-movies.png" : "assets/[name]-[hash][extname]",
          }),
          manualChunks: isWeb ? { react: ["react", "react-dom"] } : {
            react: ["react", "react-dom"],
            settings: ["./src/pages/SettingsPage"],
            movie: ["./src/pages/MoviePage"],
            tv: ["./src/pages/TVPage"],
            downloads: ["./src/pages/DownloadsPage"],
          },
        },
      },
    },
  };
});
