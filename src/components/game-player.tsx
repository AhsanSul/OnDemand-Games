"use client";

import { useState } from "react";

export function GamePlayer({ slug, title }: { slug: string; title: string }) {
  const [gameUrl, setGameUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function launchGame() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/games/${encodeURIComponent(slug)}/launch`, {
        method: "POST",
      });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) {
        throw new Error(result.error || "The game could not be started.");
      }
      setGameUrl(result.url);
    } catch (launchError) {
      setError(launchError instanceof Error ? launchError.message : "The game could not be started.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="game-player">
      {gameUrl ? (
        <iframe
          allow="autoplay; fullscreen; gamepad"
          allowFullScreen
          className="game-frame"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-pointer-lock"
          src={gameUrl}
          title={`${title} game`}
        />
      ) : (
        <div className="player-placeholder">
          <span aria-hidden="true">✳</span>
          <p>Ready when you are.</p>
          <button className="button button-dark" disabled={loading} onClick={launchGame} type="button">
            {loading ? "Loading game..." : "Play in browser"} <span aria-hidden="true">↗</span>
          </button>
          {error && <p className="player-error" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
