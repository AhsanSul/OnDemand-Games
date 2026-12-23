"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { genres } from "@/lib/games";

export function AdminUploadForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setUploading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/games", {
        method: "POST",
        body: new FormData(form),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "The game could not be uploaded.");
      }
      form.reset();
      router.refresh();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The game could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <div className="admin-form-heading">
        <div>
          <p className="eyebrow">ADD TO THE SHELF</p>
          <h2>Upload a game</h2>
        </div>
        <span className="admin-form-icon" aria-hidden="true">↗</span>
      </div>
      <div className="admin-field-grid">
        <label>
          Game title
          <input name="title" maxLength={80} required />
        </label>
        <label>
          Creator or studio
          <input name="creator" maxLength={80} required />
        </label>
      </div>
      <div className="admin-field-grid">
        <label>
          Genre
          <select name="genre" required defaultValue="">
            <option value="" disabled>Choose a genre</option>
            {genres.map((genre) => <option key={genre}>{genre}</option>)}
          </select>
        </label>
        <label>
          Tags <span>(comma separated)</span>
          <input name="tags" maxLength={200} placeholder="Cozy, Puzzle, Pixel art" />
        </label>
      </div>
      <label>
        Short description
        <textarea name="description" maxLength={600} rows={3} required />
      </label>
      <label className="upload-field">
        Browser game ZIP
        <input accept=".zip,application/zip" name="build" required type="file" />
        <span>ZIP must contain an <code>index.html</code> at its root. Up to 20 MB compressed.</span>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark" disabled={uploading} type="submit">
        {uploading ? "Uploading..." : "Upload as draft"} <span aria-hidden="true">↗</span>
      </button>
      <p className="form-footnote">Games are uploaded as drafts and remain private until you publish them.</p>
    </form>
  );
}
