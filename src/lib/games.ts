export type Game = {
  id: string;
  slug: string;
  title: string;
  creator: string;
  genre: string;
  tags: string[];
  description: string;
  entrypoint: string;
  playCount: number;
  createdAt: string;
};

export type GameRow = Omit<Game, "tags" | "playCount" | "createdAt"> & {
  tags: string;
  play_count: number;
  created_at: string;
};

export const genres = ["Adventure", "Puzzle", "Action", "Simulation", "Strategy", "Other"];

export function gameFromRow(row: GameRow): Game {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    creator: row.creator,
    genre: row.genre,
    tags: JSON.parse(row.tags) as string[],
    description: row.description,
    entrypoint: row.entrypoint,
    playCount: row.play_count,
    createdAt: row.created_at,
  };
}

export function formatPlayCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1)}m`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1)}k`;
  }
  return String(count);
}
