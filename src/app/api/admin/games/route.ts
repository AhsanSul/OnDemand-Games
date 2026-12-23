import { getEnv } from "@/lib/cloudflare";
import { contentTypeForPath, extractGameArchive, InvalidGameArchiveError } from "@/lib/game-archive";
import { AccessConfigurationError, isAccessAuthorized } from "@/lib/admin-auth";
import { genres } from "@/lib/games";
import { hasSameOrigin } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ARCHIVE_SIZE = 20 * 1024 * 1024;
const MAX_TEXT_LENGTH = {
  title: 80,
  creator: 80,
  description: 600,
  tags: 200,
};

function formText(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function slugify(value: string): string {
  const base = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "game"}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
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

  const form = await request.formData();
  const title = formText(form, "title");
  const creator = formText(form, "creator");
  const description = formText(form, "description");
  const genre = formText(form, "genre");
  const tagsInput = formText(form, "tags");
  const archive = form.get("build");

  if (
    !title ||
    title.length > MAX_TEXT_LENGTH.title ||
    !creator ||
    creator.length > MAX_TEXT_LENGTH.creator ||
    !description ||
    description.length > MAX_TEXT_LENGTH.description ||
    !genres.includes(genre) ||
    tagsInput.length > MAX_TEXT_LENGTH.tags
  ) {
    return Response.json({ error: "Check the game details and try again." }, { status: 400 });
  }
  if (!(archive instanceof File) || !archive.name.toLowerCase().endsWith(".zip") || archive.size === 0) {
    return Response.json({ error: "Choose a non-empty ZIP game build." }, { status: 400 });
  }
  if (archive.size > MAX_ARCHIVE_SIZE) {
    return Response.json({ error: "ZIP files must be 20 MB or smaller." }, { status: 413 });
  }

  const tags = [...new Set(tagsInput.split(",").map((tag) => tag.trim()).filter(Boolean))];
  if (tags.length > 10 || tags.some((tag) => tag.length > 24)) {
    return Response.json({ error: "Use up to 10 tags, each no longer than 24 characters." }, { status: 400 });
  }

  let files;
  try {
    files = await extractGameArchive(new Uint8Array(await archive.arrayBuffer()));
  } catch (error) {
    if (error instanceof InvalidGameArchiveError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  const env = await getEnv();
  const id = crypto.randomUUID();
  const slug = slugify(title);
  const uploadedKeys: string[] = [];

  try {
    for (const file of files) {
      const key = `games/${slug}/${file.path}`;
      await env.GAMES_BUCKET.put(key, file.contents, {
        httpMetadata: { contentType: contentTypeForPath(file.path) },
      });
      uploadedKeys.push(key);
    }

    await env.DB.prepare(
      `INSERT INTO games
        (id, slug, title, creator, description, genre, tags, entrypoint, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'index.html', 'draft')`,
    )
      .bind(id, slug, title, creator, description, genre, JSON.stringify(tags))
      .run();
  } catch (error) {
    if (uploadedKeys.length > 0) {
      try {
        await env.GAMES_BUCKET.delete(uploadedKeys);
      } catch (cleanupError) {
        console.error("Could not clean up an incomplete game upload.", cleanupError);
      }
    }
    console.error("Game upload failed.", error);
    return Response.json({ error: "The game could not be uploaded. Please try again." }, { status: 500 });
  }

  return Response.json({ id, slug, status: "draft" }, { status: 201 });
}
