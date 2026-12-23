import Link from "next/link";
import { Catalog } from "@/components/catalog";
import { getEnv } from "@/lib/cloudflare";
import { gameFromRow, type GameRow } from "@/lib/games";

export const dynamic = "force-dynamic";

export default async function Home() {
  const env = await getEnv();
  const { results } = await env.DB.prepare(
    `SELECT id, slug, title, creator, genre, tags, description, entrypoint, play_count, created_at
     FROM games WHERE status = 'published' ORDER BY created_at DESC`,
  ).all<GameRow>();
  const games = results.map(gameFromRow);

  return (
    <main>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Sidequest home">
          <span className="wordmark-icon" aria-hidden="true">✳</span>
          sidequest<span className="wordmark-period">.</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="active" href="#discover">Explore</a>
          <a href="#about">For creators</a>
        </nav>
        <div className="header-actions">
          <a className="button button-dark button-small" href="#discover">Browse games <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="status-dot" /> A HOME FOR SMALL GAMES</p>
          <h1>Good games.<br /><span>Good people.</span></h1>
          <p className="hero-description">
            A cozy corner of the internet for one-of-a-kind games made by independent creators.
            Find a new favorite, then pass it along.
          </p>
          <div className="hero-actions">
            <a className="button button-dark" href="#discover">Explore the shelf <span aria-hidden="true">↘</span></a>
            <a className="quiet-link" href="/admin">Admin sign-in <span aria-hidden="true">→</span></a>
          </div>
          <div className="community-note">
            <div className="avatar-stack" aria-hidden="true">
              <span>F</span><span>J</span><span>M</span><span>+</span>
            </div>
            <p><strong>Made by small teams</strong><br />and the people who love them</p>
          </div>
        </div>
        <div className="hero-art-wrap">
          <div className="hero-note note-top">A tiny world<br />to get lost in <span>↘</span></div>
          <div className="hero-art-card">
            <div className="hero-sun" />
            <div className="hero-hill hill-back" />
            <div className="hero-hill hill-front" />
            <span className="hero-flower flower-one">✿</span>
            <span className="hero-flower flower-two">✿</span>
            <span className="hero-flower flower-three">✿</span>
            <span className="hero-art-title">{games[0]?.title ?? "something new"}</span>
            <span className="hero-art-caption">
              {games[0] ? `A little world by ${games[0].creator}` : "Your next favorite is waiting"}
            </span>
            <span className="hero-play" aria-hidden="true">✳</span>
          </div>
          <div className="hero-note note-bottom"><span>✦</span> Curated with care</div>
        </div>
        <div className="hero-stamp" aria-hidden="true">PLAY<br />SOMETHING<br /><span>NEW</span></div>
      </section>

      <div className="ticker" aria-label="Discover independent games">
        <div className="ticker-track">
          {Array.from({ length: 2 }).map((_, index) => (
            <span key={index}>INDEPENDENT GAMES <b>✳</b> MADE WITH HEART <b>✳</b> PLAY SOMETHING NEW <b>✳</b> FIND YOUR PEOPLE <b>✳</b></span>
          ))}
        </div>
      </div>

      <Catalog games={games} />

      <section className="creator-banner" id="about">
        <div className="creator-doodle" aria-hidden="true">✳</div>
        <div>
          <p className="eyebrow">FOR PLATFORM ADMINS</p>
          <h2>Make room for a new game.</h2>
          <p>Upload a browser build, review it as a draft, and publish it to the community shelf.</p>
        </div>
        <Link className="button button-light" href="/admin">Open admin area <span aria-hidden="true">↗</span></Link>
      </section>

      <footer className="site-footer">
        <Link className="wordmark" href="/">
          <span className="wordmark-icon" aria-hidden="true">✳</span>
          sidequest<span className="wordmark-period">.</span>
        </Link>
        <p>For the love of little games.</p>
        <span>© 2026 Sidequest</span>
      </footer>
    </main>
  );
}
