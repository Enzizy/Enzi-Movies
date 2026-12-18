import { useEffect, useRef, useState } from "react";
import { isNativeIOS } from "../utils/platform";
import { WebVideo } from "./WebPlayer";
import { downloadMedia, exportDownload, listDownloads, openDownload, parseMediaUrl, removeDownload } from "./downloads";

const nativeSaver = isNativeIOS && window.webkit?.messageHandlers?.saveMedia;

export default function WebMedia() {
  const [input, setInput] = useState("");
  const [media, setMedia] = useState(null);
  const [items, setItems] = useState([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileInput = useRef(null);
  const controller = useRef(null);
  const canDownload = Boolean(nativeSaver) || (window.isSecureContext && "caches" in window);

  useEffect(() => {
    if (nativeSaver) return () => controller.current?.abort();
    if (!canDownload) return;
    let active = true;
    listDownloads().then((downloads) => { if (active) setItems(downloads); })
      .catch(() => { if (active) setError("Downloads storage is unavailable in this browser."); });
    return () => {
      active = false;
      controller.current?.abort();
    };
  }, [canDownload]);

  async function save() {
    if (controller.current) return;
    setNotice("");
    setError("");
    const download = new AbortController();
    controller.current = download;
    try {
      const url = parseMediaUrl(input);
      setPending(true);
      if (nativeSaver) {
        download.signal.addEventListener("abort", () => { void nativeSaver.postMessage("cancel"); });
        const name = await nativeSaver.postMessage(url.href);
        setNotice(`Saved ${name} in Files → On My iPhone → Enzi Movies.`);
        return;
      }
      // Supported browsers grant persistent storage based on their own criteria.
      void navigator.storage?.persist?.().catch(() => {});
      await downloadMedia(url, download.signal);
      setItems(await listDownloads());
      setNotice("Saved for offline playback.");
    } catch (failure) {
      if (!download.signal.aborted) setError(failure.name === "QuotaExceededError"
        ? "Your browser ran out of storage. Remove a download and try again."
        : failure.message);
    } finally {
      controller.current = null;
      setPending(false);
    }
  }

  function playLink(event) {
    event.preventDefault();
    setError("");
    try { setMedia({ url: parseMediaUrl(input).href, name: "Direct media link" }); }
    catch (failure) { setError(failure.message); }
  }

  async function playSaved(item) {
    setError("");
    try { setMedia({ ...await openDownload(item.url), name: item.name, downloadUrl: item.url }); }
    catch (failure) { setError(failure.message); }
  }

  async function remove(item) {
    if (!window.confirm(`Remove ${item.name}?`)) return;
    setError("");
    try {
      await removeDownload(item.url);
      setMedia((current) => current?.downloadUrl === item.url ? null : current);
      setItems(await listDownloads());
    } catch (failure) { setError(failure.message); }
  }

  return (
    <section className="android-panel web-media">
      <h1>Downloads</h1>
      <form className="android-card" onSubmit={playLink}>
        <label htmlFor="web-media-url">Direct media link</label>
        <input id="web-media-url" type="url" inputMode="url" placeholder="https://…/video.mp4"
          autoCapitalize="off" autoComplete="off" spellCheck={false}
          value={input} onChange={(event) => setInput(event.target.value)} />
        <input ref={fileInput} type="file" accept="video/*,audio/*,.mkv" hidden onChange={(event) => {
          const file = event.target.files[0];
          if (file) {
            setError("");
            setMedia({ file, name: file.name });
          }
          event.target.value = "";
        }} />
        <div className="android-actions">
          <button className="android-primary" type="submit" disabled={!input.trim()}>Play link</button>
          <button type="button" disabled={pending || !canDownload || !input.trim()} onClick={save}>Download file</button>
          <button type="button" onClick={() => fileInput.current.click()}>Open local video</button>
        </div>
      </form>
      {!canDownload && <p>Offline downloads need HTTPS or a local preview.</p>}
      {pending && <div className="android-card">
        <span role="status">Downloading. Keep Downloads open until it finishes.</span>
        <div className="android-actions"><button onClick={() => controller.current?.abort()}>Cancel</button></div>
      </div>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {media && <div className="android-card">
        <div className="web-media-heading">
          <strong>{media.name}</strong>
          <button onClick={() => setMedia(null)}>Close player</button>
        </div>
        <WebVideo url={media.url} file={media.file} />
      </div>}
      {nativeSaver ? <p>Find downloads in Files → On My iPhone → Enzi Movies. Use Open local video to play them.</p>
        : <h2>Saved on this device</h2>}
      {!nativeSaver && items.length === 0 && <p>No downloads yet.</p>}
      {items.map((item) => <article className="android-card" key={item.url}>
        <strong>{item.name}</strong>
        <div className="android-actions">
          <button className="android-primary" onClick={() => playSaved(item)}>Play</button>
          <button onClick={() => {
            setError("");
            void exportDownload(item.url, item.name).catch((failure) => setError(failure.message));
          }}>Save a copy</button>
          <button onClick={() => remove(item)}>Remove</button>
        </div>
      </article>)}
    </section>
  );
}
