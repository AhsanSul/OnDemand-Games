/// <reference types="@cloudflare/workers-types" />

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    GAMES_BUCKET: R2Bucket;
    PUBLISHED_GAMES_BUCKET: R2Bucket;
    GAME_ASSET_BASE_URL: string;
    CF_ACCESS_TEAM_DOMAIN: string;
    CF_ACCESS_AUD: string;
  }
}

export {};
