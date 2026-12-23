# Sidequest

A Next.js game platform for a community of independent creators. The first release focuses on public discovery, browser games, and a protected admin upload/publishing workflow; player accounts and downloads are intentionally deferred.

## Current scope

- Public storefront with search, genre/tag filters, and newest/most-played sorting backed by D1.
- Game pages that launch browser builds in a sandboxed iframe from a separate origin.
- Cloudflare Access JWT validation for admin pages and upload/publish API routes.
- Admin upload form for ZIP builds, draft review, and explicit publishing.
- ZIP path validation and decompression limits before game files are stored in R2.

## Run locally

```sh
npm install
npx wrangler d1 migrations apply sidequest-games --local
npm run dev
```

Then open `http://localhost:3000`. To configure local Cloudflare bindings, copy `.dev.vars.example` to `.dev.vars` and replace its example values. The admin page requires a valid Cloudflare Access JWT.

## Validate

```sh
npm run lint
npm run build
```

## Cloudflare setup

This project uses the Cloudflare OpenNext adapter. Cloudflare free-plan quotas and features can change, so check current Cloudflare pricing before launch.

1. Create a D1 database and the two R2 buckets:

   ```sh
   npx wrangler d1 create sidequest-games
   npx wrangler r2 bucket create sidequest-games-drafts
   npx wrangler r2 bucket create sidequest-games-builds
   ```

2. Replace the placeholder `database_id` in `wrangler.jsonc` with the ID returned by Wrangler.
3. Apply the initial migration:

   ```sh
   npx wrangler d1 migrations apply sidequest-games --remote
   ```

4. Set `GAME_ASSET_BASE_URL` to the HTTPS origin for the published bucket (for example, `https://games.example.com`).
5. Create a Cloudflare Access application for `/admin*` and `/api/admin/*`, with an allow policy limited to the designated admin users. Set `CF_ACCESS_TEAM_DOMAIN` to your team domain and `CF_ACCESS_AUD` to the Access application's audience tag. These runtime variables can be added as Worker secrets or environment variables.
6. Configure `sidequest-games-builds` (the `PUBLISHED_GAMES_BUCKET`) with the `games.example.com` custom domain. Keep `sidequest-games-drafts` private.
7. Build and deploy:

   ```sh
   npm run cf:deploy
   ```

Only published game files are copied to the public R2 bucket. Draft files remain in the private bucket. The app embeds public builds only when `GAME_ASSET_BASE_URL` is a separate HTTPS origin; each game iframe is sandboxed. Do not point that domain at the main site origin.
