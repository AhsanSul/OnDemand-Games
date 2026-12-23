import { getEnv } from "@/lib/cloudflare";
import { AccessConfigurationError, isAccessAuthorized } from "@/lib/admin-auth";
import { hasSameOrigin } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: RouteContext<"/api/admin/games/[id]/publish">,
) {
  if (!hasSameOrigin(_request)) {
    return Response.json({ error: "Same-origin requests are required." }, { status: 403 });
  }
  try {
    if (!(await isAccessAuthorized())) {
      return Response.json({ error: "Admin authentication required." }, { status: 401 });
    }
  } catch (error) {
    if (error instanceof AccessConfigurationError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }

  const { id } = await params;
  const env = await getEnv();
  const game = await env.DB.prepare("SELECT slug FROM games WHERE id = ? AND status = 'draft'")
    .bind(id)
    .first<{ slug: string }>();

  if (!game) {
    return Response.json({ error: "Draft game not found." }, { status: 404 });
  }

  const prefix = `games/${game.slug}/`;
  const { objects, truncated } = await env.GAMES_BUCKET.list({ prefix, limit: 301 });
  if (truncated || !objects.some((object) => object.key === `${prefix}index.html`)) {
    return Response.json({ error: "The uploaded game is missing its index.html file." }, { status: 409 });
  }

  const copiedKeys: string[] = [];
  try {
    for (const object of objects) {
      const source = await env.GAMES_BUCKET.get(object.key);
      if (!source) {
        throw new Error(`Draft object ${object.key} disappeared during publishing.`);
      }
      await env.PUBLISHED_GAMES_BUCKET.put(object.key, source.body, {
        httpMetadata: source.httpMetadata ?? undefined,
        customMetadata: source.customMetadata ?? undefined,
      });
      copiedKeys.push(object.key);
    }

    const result = await env.DB.prepare(
      "UPDATE games SET status = 'published', updated_at = datetime('now') WHERE id = ? AND status = 'draft'",
    )
      .bind(id)
      .run();

    if (result.meta.changes !== 1) {
      throw new Error("The draft changed before it could be published.");
    }
  } catch (error) {
    if (copiedKeys.length > 0) {
      try {
        await env.PUBLISHED_GAMES_BUCKET.delete(copiedKeys);
      } catch (cleanupError) {
        console.error("Could not clean up an incomplete published game.", cleanupError);
      }
    }
    console.error("Game publishing failed.", error);
    return Response.json({ error: "The game could not be published. Please try again." }, { status: 500 });
  }

  try {
    await env.GAMES_BUCKET.delete(objects.map((object) => object.key));
  } catch (cleanupError) {
    console.error("Could not remove the private draft copies after publishing.", cleanupError);
  }

  return Response.json({ status: "published" });
}
