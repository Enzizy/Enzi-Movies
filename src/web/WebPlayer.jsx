import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CloseIcon, ExternalLinkIcon } from "../components/Icons";

const embedIssues = {
  vidfast: "VidFast asks for the player’s sandbox to be disabled.",
  vidnest: "VidNest asks for the player’s sandbox to be disabled.",
  aether: "Aether blocks playback inside another website.",
  vidlove: "Vidlove’s player address could not be reached in the last check.",
};

function ExpandIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" />
  </svg>;
}

export function WebProviderPlayer({ url, title, sources, sourceId, onSourceChange, language }) {
  const dialogRef = useRef(null);
  const expandRef = useRef(null);
  const sourceRef = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [retryUrl, setRetryUrl] = useState(null);
  const titleId = useId();
  const embedIssue = embedIssues[sourceId];
  const showFallback = Boolean(url && embedIssue && retryUrl !== url);
  const hasVidRift = sources.some((source) => source.id === "vidrift");

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.show();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  function setFullscreen(next) {
    const dialog = dialogRef.current;
    // Toggle the top layer on the same dialog so the server iframe keeps playing.
    dialog.close();
    if (next) dialog.showModal();
    else dialog.show();
    setExpanded(next);
    const focusTarget = !next && showFallback ? sourceRef.current : expandRef.current;
    focusTarget.focus({ preventScroll: true });
  }

  return (
    <dialog ref={dialogRef} className="web-provider-player" aria-labelledby={titleId} onCancel={(event) => {
      event.preventDefault();
      if (expanded) setFullscreen(false);
    }}>
      <header className="web-player-toolbar">
        <strong className="web-player-title" id={titleId}>{title}</strong>
        <select ref={sourceRef} className="web-player-control" aria-label="Playback server" value={sourceId}
          onChange={(event) => {
            setRetryUrl(null);
            onSourceChange(event.target.value);
          }}>
          {sources.map((source) => <option key={source.id} value={source.id}>{source.label}</option>)}
        </select>
        {language && !showFallback && <button className="web-player-control" type="button" onClick={language.onToggle}
          aria-label={language.label}>{language.value}</button>}
        {url && !showFallback && <a className="web-player-control web-player-external" href={url} target="_blank"
          rel="noopener noreferrer" aria-label="Open server in browser" title="Open server in browser">
          <ExternalLinkIcon size={17} />
        </a>}
        <button className="web-player-control web-player-expand" ref={expandRef} type="button"
          hidden={showFallback && !expanded} onClick={() => setFullscreen(!expanded)}>
          {expanded ? <CloseIcon /> : <ExpandIcon />}
          {expanded ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </header>
      <div className="web-player-frame">
        {showFallback ? (
          <div className="web-player-fallback">
            <p role="status">{embedIssue}</p>
            <div className="web-player-fallback-actions">
              {hasVidRift && <button className="web-player-control" type="button"
                onClick={() => onSourceChange("vidrift")}>Use VidRift</button>}
              <a className="web-player-control" href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLinkIcon size={17} /> Open in browser
              </a>
              <button className="web-player-control" type="button" onClick={() => setRetryUrl(url)}>
                Retry in app
              </button>
            </div>
          </div>
        ) : url ? (
          <iframe
            key={url}
            src={url}
            title={`${title} player`}
            sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
          />
        ) : <p className="web-player-status" role="status">Waiting for a server address.</p>}
      </div>
    </dialog>
  );
}

export function WebVideo({ url, file }) {
  const videoRef = useRef(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const fileUrl = file && URL.createObjectURL(file);
    const source = fileUrl || url;
    let hls;
    let active = true;
    setError("");
    setReady(false);

    const showError = () => setError("This video could not play. Check the link or try a format your browser supports.");
    video.addEventListener("error", showError);

    if (!file && /\.m3u8$/i.test(new URL(url).pathname) && !video.canPlayType("application/vnd.apple.mpegurl")) {
      void import("hls.js").then(({ default: Hls }) => {
        if (!active) return;
        if (!Hls.isSupported()) {
          showError();
          return;
        }
        hls = new Hls();
        hls.on(Hls.Events.ERROR, (_event, data) => { if (data.fatal) showError(); });
        hls.loadSource(source);
        hls.attachMedia(video);
      }).catch(() => { if (active) showError(); });
    } else {
      video.src = source;
    }

    return () => {
      active = false;
      video.removeEventListener("error", showError);
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [url, file]);

  async function expandVideo() {
    const video = videoRef.current;
    try {
      if (video.webkitSupportsFullscreen && video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else await video.requestFullscreen();
    } catch {
      setError("Fullscreen is unavailable for this video. You can still use the inline player.");
    }
  }

  return (
    <>
      <video ref={videoRef} controls playsInline preload="metadata" onLoadedMetadata={() => setReady(true)} />
      {ready && <div className="web-video-actions">
        <button type="button" onClick={expandVideo}><ExpandIcon /> Fullscreen</button>
      </div>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
