const CACHE_PREFIX = "enzi-movies-shell-";
const SHELL_CACHE = CACHE_PREFIX + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== SHELL_CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function serveDownload(request) {
  const cache = await caches.open(DOWNLOADS_CACHE);
  const saved = await cache.match(request.url);
  if (!saved) return new Response(null, { status: 404 });

  const headers = new Headers(saved.headers);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "no-store");
  const range = request.headers.get("Range");
  if (!range) return new Response(saved.body, { headers });

  // Safari asks for byte ranges even for media saved on the device.
  const bytes = await saved.blob();
  const size = bytes.size;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const unsatisfiable = () => new Response(null, {
    status: 416, headers: { "Content-Range": `bytes */${size}` },
  });
  if (!match || (!match[1] && !match[2]) || !size) return unsatisfiable();
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (!Number.isSafeInteger(start) || start > end) return unsatisfiable();

  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", end - start + 1);
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(DOWNLOAD_PATH)) {
    event.respondWith(serveDownload(request));
  } else if (request.mode === "navigate" && (url.pathname === "/" || url.pathname === "/index.html")) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(SHELL_CACHE);
      return await cache.match("/index.html") || Response.error();
    }));
  } else if (ASSETS.includes(url.pathname) && !request.headers.has("Range")) {
    event.respondWith(caches.open(SHELL_CACHE).then(async (cache) =>
      await cache.match(url.pathname) || fetch(request),
    ));
  }
});
