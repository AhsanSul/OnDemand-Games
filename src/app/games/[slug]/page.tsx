import Link from "next/link";
import { notFound } from "next/navigation";
import { GamePlayer } from "@/components/game-player";
import { getEnv } from "@/lib/cloudflare";
import { gameFromRow, type GameRow } from "@/lib/games";

export const dynamic = "force-dynamic";

export default async function GamePage({ params }: PageProps<"/games/[slug]">) {
  const { slug } = await params;
  const env = await getEnv();
  const row = await env.DB.prepare(
    `SELECT id, slug, title, creator, genre, tags, description, entrypoint, play_count, created_at
     FROM games WHERE slug = ? AND status = 'published'`,
  )
    .bind(slug)
    .first<GameRow>();

  if (!row) notFound();
  const game = gameFromRow(row);
  const genreMarks: Record<string, string> = {
    Adventure: "✿",
    Puzzle: "◉",
    Action: "↗",
    Simulation: "☾",
    Strategy: "♜",
    Other: "✳",
  };

  return (
    <main className="detail-page">
      <header className="site-header">
        <Link className="wordmark" href="/">
          <span className="wordmark-icon" aria-hidden="true">✳</span>
          sidequest<span className="wordmark-period">.</span>
        </Link>
        <Link className="quiet-link" href="/#discover">← Back to the shelf</Link>
      </header>
      <section className="detail-content">
        <div className={`detail-art art-${game.genre.toLowerCase()}`}>
          <span className="detail-art-mark" aria-hidden="true">{genreMarks[game.genre] ?? "✳"}</span>
        </div>
        <div className="detail-copy">
          <p className="eyebrow">{game.genre.toUpperCase()} · BY {game.creator.toUpperCase()}</p>
          <h1>{game.title}</h1>
          <p className="detail-description">{game.description}</p>
          <div className="tag-row">
            {game.tags.map((item) => <span className="tag" key={item}>{item}</span>)}
          </div>
          <GamePlayer slug={game.slug} title={game.title} />
          <Link className="quiet-link more-games-link" href="/#discover">Discover another game <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </main>
  );
}
