import { useState } from "react";
import { isNativeIOS } from "../utils/platform";
import { storage, STORAGE_KEYS } from "../utils/storage";

export const modeLabels = {
  protected: "Protected",
  compatibility: "Compatibility",
};

export function usePlaybackMode() {
  const [mode, setMode] = useState(() =>
    storage.get(STORAGE_KEYS.WEB_PLAYBACK_MODE) === "compatibility" ? "compatibility" : "protected",
  );

  function saveMode(next) {
    storage.set(STORAGE_KEYS.WEB_PLAYBACK_MODE, next);
    setMode(next);
  }

  return [mode, saveMode];
}

export function PlaybackModeOptions({ mode, onChange }) {
  return (
    <div className="web-mode-options" role="group" aria-label="Playback mode">
      {Object.entries(modeLabels).map(([value, label]) => (
        <button key={value} type="button" aria-pressed={mode === value}
          onClick={() => onChange(value)}>
          <strong>{label}</strong>
          <span>{value === "protected"
            ? "Blocks player pop-ups and redirects. Some servers may refuse to play."
            : "Turns off the sandbox for more servers. Ads, pop-ups and redirects may appear."}</span>
        </button>
      ))}
    </div>
  );
}

export function WebPlaybackSettings() {
  const [mode, saveMode] = usePlaybackMode();
  if (isNativeIOS) {
    return (
      <div className="android-card">
        <h2>Player protection</h2>
        <p className="web-mode-note">Enzi blocks new windows, external app links and known ad domains. Ads inside the video can still appear.</p>
      </div>
    );
  }
  return (
    <div className="android-card">
      <h2>Playback mode</h2>
      <PlaybackModeOptions mode={mode} onChange={saveMode} />
      <p className="web-mode-note">Applies to movies and series on this device. You can also change it in the player.</p>
    </div>
  );
}
