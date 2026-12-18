import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CloseIcon, RatingShieldIcon } from "../components/Icons";
import { isNativeIOS } from "../utils/platform";
import { modeLabels, PlaybackModeOptions, usePlaybackMode } from "./PlaybackMode";

const protectedSandbox = "allow-scripts allow-same-origin allow-forms allow-presentation";
const embedIssues = {
  aether: "Aether blocks playback inside another website.",
  vidlove: "Vidlove is currently unavailable. Try VidRift for this title.",
};

function ExpandIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" />
  </svg>;
}

export function WebProviderPlayer({ url, title, sources, sourceId, onSourceChange, language }) {
  const dialogRef = useRef(null);
  const modeDialogRef = useRef(null);
  const expandRef = useRef(null);
  const sourceRef = useRef(null);
  const [mode, saveMode] = usePlaybackMode();
  const [expanded, setExpanded] = useState(false);
  const [retryUrl, setRetryUrl] = useState(null);
  const titleId = useId();
  const modeTitleId = useId();
  const isProtected = !isNativeIOS && mode === "protected";
  const needsCompatibility = isProtected && (sourceId === "vidfast" || sourceId === "vidnest");
  const embedIssue = needsCompatibility
    ? "This server requests Compatibility mode. You can also try VidRift with protection on."
    : embedIssues[sourceId];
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

  function changeMode(next) {
    modeDialogRef.current.close();
    if (next === mode) return;
    setRetryUrl(null);
    saveMode(next);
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
        {!isNativeIOS && <button type="button" className="web-player-control web-player-mode" aria-haspopup="dialog"
          aria-label={`Playback mode: ${modeLabels[mode]}`} onClick={() => modeDialogRef.current.showModal()}>
          {isProtected && <RatingShieldIcon size={15} />}
          {modeLabels[mode]}
        </button>}
        {language && !showFallback && <button className="web-player-control web-player-language" type="button" onClick={language.onToggle}
          aria-label={language.label}>{language.value}</button>}
        <button className="web-player-control web-player-expand" ref={expandRef} type="button"
          aria-label={expanded ? "Exit fullscreen" : "Fullscreen"}
          hidden={showFallback && !expanded} onClick={() => setFullscreen(!expanded)}>
          {expanded ? <CloseIcon /> : <ExpandIcon />}
          <span>{expanded ? "Exit fullscreen" : "Fullscreen"}</span>
        </button>
      </header>
      {!isNativeIOS && <dialog className="web-mode-dialog" ref={modeDialogRef} aria-labelledby={modeTitleId}
        onCancel={(event) => event.stopPropagation()}>
        <header>
          <h2 id={modeTitleId}>Playback mode</h2>
          <button type="button" className="web-player-control" aria-label="Close playback modes"
            onClick={() => modeDialogRef.current.close()}><CloseIcon /></button>
        </header>
        <PlaybackModeOptions mode={mode} onChange={changeMode} />
        <p className="web-mode-note">Changing modes reloads the player and saves your choice for all titles on this device.</p>
      </dialog>}
      <div className="web-player-frame">
        {showFallback ? (
          <div className="web-player-fallback">
            <p role="status">{embedIssue}</p>
            <div className="web-player-fallback-actions">
              {needsCompatibility && <button type="button" className="web-player-control web-player-fallback-primary"
                onClick={() => modeDialogRef.current.showModal()}>Change mode</button>}
              {hasVidRift && <button className="web-player-control web-player-fallback-primary" type="button"
                onClick={() => onSourceChange("vidrift")}>Use VidRift</button>}
              <button className="web-player-control" type="button" onClick={() => setRetryUrl(url)}>
                Retry in app
              </button>
            </div>
          </div>
        ) : url ? (
          <iframe
            key={`${mode}:${url}`}
            src={url}
            title={`${title} player`}
            sandbox={isProtected ? protectedSandbox : undefined}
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
