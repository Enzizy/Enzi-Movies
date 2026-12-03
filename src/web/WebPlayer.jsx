import { useEffect, useRef, useState } from "react";

export function WebProviderPlayer({ url, title }) {
  if (!url) return <p className="web-player-status" role="status">Waiting for a server address.</p>;

  return (
    <div className="web-provider-player">
      <iframe
        key={url}
        src={url}
        title={`${title} player`}
        sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
      />
      <a href={url} target="_blank" rel="noopener noreferrer">Open server in browser</a>
    </div>
  );
}

export function WebVideo({ url, file }) {
  const videoRef = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    const fileUrl = file && URL.createObjectURL(file);
    const source = fileUrl || url;
    let hls;
    let active = true;
    setError("");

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

  return (
    <>
      <video ref={videoRef} controls playsInline preload="metadata" />
      {error && <p role="alert">{error}</p>}
    </>
  );
}
