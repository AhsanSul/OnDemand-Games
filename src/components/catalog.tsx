"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatPlayCount, type Game } from "@/lib/games";

const genreMarks: Record<string, string> = {
  Adventure: "✿",
  Puzzle: "◉",
  Action: "↗",
  Simulation: "☾",
  Strategy: "♜",
  Other: "✳",
};

export function Catalog({ games }: { games: Game[] }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All genres");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState("newest");
  const tags = useMemo(() => [...new Set(games.flatMap((game) => game.tags))].sort(), [games]);
  const genreFilters = ["All genres", ...new Set(games.map((game) => game.genre))];

  const visibleGames = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const result = games.filter((game) => {
      const matchesGenre = genre === "All genres" || game.genre === genre;
      const matchesTag = !tag || game.tags.includes(tag);
      const searchable = [game.title, game.creator, game.genre, game.description, ...game.tags]
        .join(" ")
        .toLowerCase();
      return matchesGenre && matchesTag && (!normalizedQuery || searchable.includes(normalizedQuery));
    });

    if (sort === "popular") {
      return [...result].sort((first, second) => second.playCount - first.playCount);
    }

    return [...result].sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  }, [games, genre, query, sort, tag]);

  return (
    <section className="catalog-section" id="discover">
      <div className="section-heading">
        <div>
          <p className="eyebrow">THE COMMUNITY SHELF</p>
          <h2>Find your next little obsession.</h2>
        </div>
        <label className="sort-control">
          <span className="sr-only">Sort games</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="newest">Newest</option>
            <option value="popular">Most played</option>
          </select>
        </label>
      </div>

      <div className="catalog-tools">
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <span className="sr-only">Search games</span>
          <input
            type="search"
            placeholder="Search games, genres, creators..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <kbd>⌘ K</kbd>
        </label>
        <div className="genre-list" aria-label="Filter by genre">
          {genreFilters.map((item) => (
            <button
              className={`genre-chip${genre === item ? " selected" : ""}`}
              key={item}
              onClick={() => setGenre(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
        {tags.length > 0 && (
          <div className="tag-list" aria-label="Filter by tag">
            <span className="filter-label">PLAY STYLE</span>
            {tags.map((item) => (
              <button
                className={`tag-chip${tag === item ? " selected" : ""}`}
                key={item}
                onClick={() => setTag(tag === item ? "" : item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      {visibleGames.length > 0 ? (
        <div className="game-grid">
          {visibleGames.map((game) => (
            <Link className="game-card" href={`/games/${game.slug}`} key={game.slug}>
              <div className={`game-art art-${game.genre.toLowerCase()}`}>
                <span className="art-mark" aria-hidden="true">{genreMarks[game.genre] ?? "✳"}</span>
                <span className="art-label">{game.genre}</span>
              </div>
              <div className="game-info">
                <div className="game-title-row">
                  <h3>{game.title}</h3>
                  <span className="play-count" aria-label={`${game.playCount} plays`}>
                    <span aria-hidden="true">◉</span> {formatPlayCount(game.playCount)} plays
                  </span>
                </div>
                <p className="creator-name">by {game.creator}</p>
                <p className="game-description">{game.description}</p>
                <div className="tag-row">
                  {game.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span aria-hidden="true">✳</span>
          <h3>No games found just yet</h3>
          <p>Try another search or choose a different genre.</p>
          <button
            className="text-button"
            onClick={() => {
              setQuery("");
              setGenre("All genres");
              setTag("");
            }}
            type="button"
          >
            Clear filters
          </button>
        </div>
      )}
      {games.length > 0 && <p className="catalog-note">A small collection of independent games, made with care.</p>}
    </section>
  );
}
