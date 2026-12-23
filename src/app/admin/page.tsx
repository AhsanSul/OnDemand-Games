import Link from "next/link";
import { AdminUploadForm } from "@/components/admin-upload-form";
import { PublishButton } from "@/components/publish-button";
import { getEnv } from "@/lib/cloudflare";
import { AccessConfigurationError, isAccessAuthorized } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

type AdminGame = {
  id: string;
  title: string;
  creator: string;
  genre: string;
  status: "draft" | "published";
  created_at: string;
};

export default async function AdminPage() {
  let authorized: boolean;
  try {
    authorized = await isAccessAuthorized();
  } catch (error) {
    if (!(error instanceof AccessConfigurationError)) throw error;
    return (
      <main className="admin-unauthorized">
        <span aria-hidden="true">✳</span>
        <h1>Admin access is not configured</h1>
        <p>Set up Cloudflare Access for the admin routes before using the game management area.</p>
        <Link className="quiet-link" href="/">Back to Sidequest <span aria-hidden="true">→</span></Link>
      </main>
    );
  }
  if (!authorized) {
    return (
      <main className="admin-unauthorized">
        <span aria-hidden="true">✳</span>
        <h1>Admin sign-in required</h1>
        <p>Sign in through the configured Cloudflare Access application to manage games.</p>
        <Link className="quiet-link" href="/">Back to Sidequest <span aria-hidden="true">→</span></Link>
      </main>
    );
  }

  const env = await getEnv();
  const { results } = await env.DB.prepare(
    `SELECT id, title, creator, genre, status, created_at
     FROM games ORDER BY created_at DESC`,
  ).all<AdminGame>();

  return (
    <main className="admin-page">
      <header className="admin-header">
        <Link className="wordmark" href="/">
          <span className="wordmark-icon" aria-hidden="true">✳</span>
          sidequest<span className="wordmark-period">.</span>
        </Link>
        <Link className="quiet-link" href="/">View public site <span aria-hidden="true">↗</span></Link>
      </header>
      <section className="admin-main">
        <div className="admin-intro">
          <p className="eyebrow">SIDEQUEST ADMIN</p>
          <h1>Make room for<br /><em>something good.</em></h1>
          <p>Upload a browser game as a draft, check it, then publish it to the community shelf.</p>
        </div>
        <AdminUploadForm />
        <section className="admin-library">
          <div className="admin-library-heading">
            <div>
              <p className="eyebrow">GAME LIBRARY</p>
              <h2>All games <span>{results.length}</span></h2>
            </div>
          </div>
          {results.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Game</th><th>Genre</th><th>Status</th><th>Added</th><th /></tr>
                </thead>
                <tbody>
                  {results.map((game) => (
                    <tr key={game.id}>
                      <td><strong>{game.title}</strong><span>by {game.creator}</span></td>
                      <td>{game.genre}</td>
                      <td><span className={`status-pill status-${game.status}`}>{game.status}</span></td>
                      <td>{new Date(`${game.created_at.replace(" ", "T")}Z`).toLocaleDateString()}</td>
                      <td>{game.status === "draft" && <PublishButton id={game.id} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">Your library is empty. Upload a game ZIP to add the first draft.</div>
          )}
        </section>
      </section>
      <footer className="site-footer">
        <Link className="wordmark" href="/">
          <span className="wordmark-icon" aria-hidden="true">✳</span>
          sidequest<span className="wordmark-period">.</span>
        </Link>
        <p>Private admin workspace</p>
        <span>© 2026 Sidequest</span>
      </footer>
    </main>
  );
}
