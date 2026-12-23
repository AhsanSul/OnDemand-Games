"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function PublishButton({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);

  async function publish() {
    setPublishing(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/games/${encodeURIComponent(id)}/publish`, {
        method: "POST",
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "The game could not be published.");
      }
      router.refresh();
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "The game could not be published.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="publish-action">
      <button className="publish-button" disabled={publishing} onClick={publish} type="button">
        {publishing ? "Publishing..." : "Publish"}
      </button>
      {error && <span className="publish-error" role="alert">{error}</span>}
    </div>
  );
}
