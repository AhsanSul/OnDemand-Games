import { getEnv } from "@/lib/cloudflare";
import { hasSameOrigin } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/games/[slug]/launch">,
) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Same-origin requests are required." }, { status: 403 });
  }

  const { slug } = await params;
  const env = await getEnv();
  const game = await env.DB.prepare(
    "SELECT entrypoint FROM games WHERE slug = ? AND status = 'published'",
  )
    .bind(slug)
    .first<{ entrypoint: string }>();

  if (!game) {
    return Response.json({ error: "Published game not found." }, { status: 404 });
  }

  const configuredBase = env.GAME_ASSET_BASE_URL?.trim();
  if (!configuredBase) {
    return Response.json({ error: "Game hosting is not configured yet." }, { status: 503 });
  }

  let assetUrl: URL;
  try {
    assetUrl = new URL(configuredBase);
  } catch {
    return Response.json({ error: "Game hosting has an invalid URL configuration." }, { status: 503 });
  }

  if (
    assetUrl.protocol !== "https:" ||
    assetUrl.origin === new URL(request.url).origin ||
    assetUrl.username ||
    assetUrl.password ||
    assetUrl.search ||
    assetUrl.hash
  ) {
    return Response.json({ error: "Game hosting must use a separate HTTPS origin." }, { status: 503 });
  }

  const basePath = assetUrl.pathname.replace(/\/+$/, "");
  const encodedPath = game.entrypoint.split("/").map(encodeURIComponent).join("/");
  assetUrl.pathname = `${basePath}/games/${encodeURIComponent(slug)}/${encodedPath}`;

  await env.DB.prepare(
    "UPDATE games SET play_count = play_count + 1 WHERE slug = ? AND status = 'published'",
  )
    .bind(slug)
    .run();

  return Response.json({ url: assetUrl.href });
}
