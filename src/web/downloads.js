export const DOWNLOADS_CACHE = "enzi-movies-downloads";
export const DOWNLOAD_PATH = "/.enzi-movies-downloads/";

const mediaTypes = {
  mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime",
  webm: "video/webm", mkv: "video/x-matroska", mp3: "audio/mpeg",
  m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg",
};

export function parseMediaUrl(value) {
  let url;
  try { url = new URL(value.trim()); } catch { /* Use the same message for invalid URLs. */ }
  if (!url || url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Enter a direct HTTPS media link.");
  }
  return url;
}

export async function listDownloads() {
  const cache = await caches.open(DOWNLOADS_CACHE);
  const requests = await cache.keys();
  return requests.reverse().map(({ url }) => ({
    url,
    name: decodeURIComponent(new URL(url).pathname.split("/").at(-1)),
  }));
}

export async function downloadMedia(url, signal) {
  if (/\.m3u8$/i.test(url.pathname)) throw new Error("Offline downloads require a direct media file such as MP4.");
  const cache = await caches.open(DOWNLOADS_CACHE);
  // The browser contacts the media source directly. A server must explicitly
  // allow cross-origin downloads before JavaScript can save the response.
  const response = await fetch(url, { signal, credentials: "omit", cache: "no-store" }).catch((error) => {
    if (signal.aborted) throw error;
    throw new Error("Could not download this link. The source must allow browser downloads from this site.");
  });
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw new Error(`The source did not return a complete media file (HTTP ${response.status}).`);
  }

  const responseUrl = new URL(response.url);
  const fileName = responseUrl.pathname.split("/").at(-1) || "Video";
  let name;
  try { name = decodeURIComponent(fileName); } catch { name = fileName; }
  const extension = responseUrl.pathname.split(".").at(-1)?.toLowerCase();
  const type = response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  const mediaType = /^(video|audio)\//.test(type) && !type.includes("mpegurl") ? type
    : (!type || type === "application/octet-stream") && Object.hasOwn(mediaTypes, extension) ? mediaTypes[extension]
    : null;
  if (!mediaType) {
    await response.body.cancel();
    throw new Error("This link did not return a supported direct media file.");
  }

  const key = `${DOWNLOAD_PATH}${crypto.randomUUID()}/${encodeURIComponent(name)}`;
  try {
    await cache.put(key, new Response(response.body, { headers: { "Content-Type": mediaType } }));
    signal.throwIfAborted();
  } catch (error) {
    await cache.delete(key);
    throw error;
  }
}

async function readDownload(url) {
  const cache = await caches.open(DOWNLOADS_CACHE);
  const response = await cache.match(url);
  if (!response) throw new Error("This download is no longer stored on this device.");
  return response;
}

export async function openDownload(url) {
  const response = await readDownload(url);
  if (navigator.serviceWorker?.controller) {
    await response.body?.cancel();
    return { url };
  }
  return { file: await response.blob() };
}

export async function exportDownload(url, name) {
  const response = await readDownload(url);
  const link = document.createElement("a");
  const fileUrl = URL.createObjectURL(await response.blob());
  link.href = fileUrl;
  link.download = name;
  try { link.click(); }
  finally { window.setTimeout(() => URL.revokeObjectURL(fileUrl), 30_000); }
}

export async function removeDownload(url) {
  const cache = await caches.open(DOWNLOADS_CACHE);
  await cache.delete(url);
}
