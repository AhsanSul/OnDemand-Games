import { Unzip, UnzipInflate, UnzipPassThrough } from "fflate";

const MAX_FILE_COUNT = 300;
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_TOTAL_SIZE = 32 * 1024 * 1024;

export type ExtractedGameFile = {
  path: string;
  contents: Uint8Array;
};

export class InvalidGameArchiveError extends Error {}

function safeArchivePath(name: string): string | null {
  if (!name || name.startsWith("/") || name.includes("\\") || name.includes("\0")) {
    throw new InvalidGameArchiveError("The ZIP contains an unsafe file path.");
  }

  const isDirectory = name.endsWith("/");
  const segments = (isDirectory ? name.slice(0, -1) : name).split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) {
    throw new InvalidGameArchiveError("The ZIP contains an unsafe file path.");
  }

  return isDirectory ? null : segments.join("/");
}

function concatenate(chunks: Uint8Array[], length: number): Uint8Array {
  const contents = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    contents.set(chunk, offset);
    offset += chunk.length;
  }
  return contents;
}

export function extractGameArchive(archive: Uint8Array): Promise<ExtractedGameFile[]> {
  return new Promise((resolve, reject) => {
    const extracted: ExtractedGameFile[] = [];
    const paths = new Set<string>();
    let entryCount = 0;
    let totalSize = 0;
    let pendingFiles = 0;
    let inputComplete = false;
    let failed = false;

    const fail = (message: string) => {
      if (failed) return;
      failed = true;
      reject(new InvalidGameArchiveError(message));
    };

    const finishIfReady = () => {
      if (!inputComplete || pendingFiles !== 0 || failed) return;
      if (!paths.has("index.html")) {
        fail("The ZIP must contain an index.html file at its root.");
        return;
      }
      resolve(extracted);
    };

    const unzip = new Unzip((file) => {
      if (failed) return;
      entryCount += 1;
      if (entryCount > MAX_FILE_COUNT) {
        fail(`The ZIP may contain at most ${MAX_FILE_COUNT} entries.`);
        file.terminate();
        return;
      }

      let path: string | null;
      try {
        path = safeArchivePath(file.name);
      } catch {
        fail("The ZIP contains an unsafe file path.");
        file.terminate();
        return;
      }
      if (path === null) return;
      if (paths.has(path)) {
        fail("The ZIP contains duplicate file paths.");
        file.terminate();
        return;
      }
      const filePath = path;
      paths.add(filePath);
      pendingFiles += 1;

      const chunks: Uint8Array[] = [];
      let fileSize = 0;
      file.ondata = (error, chunk, final) => {
        if (error) {
          fail("The ZIP could not be decompressed.");
          return;
        }

        fileSize += chunk.length;
        totalSize += chunk.length;
        if (fileSize > MAX_FILE_SIZE || totalSize > MAX_TOTAL_SIZE) {
          fail("The expanded ZIP exceeds the allowed size.");
          file.terminate();
          return;
        }
        chunks.push(chunk);

        if (final) {
          extracted.push({ path: filePath, contents: concatenate(chunks, fileSize) });
          pendingFiles -= 1;
          finishIfReady();
        }
      };

      try {
        file.start();
      } catch {
        pendingFiles -= 1;
        fail("The ZIP uses an unsupported compression method.");
      }
    });

    unzip.register(UnzipPassThrough);
    unzip.register(UnzipInflate);

    try {
      unzip.push(archive, true);
      inputComplete = true;
      finishIfReady();
    } catch {
      fail("The file is not a valid ZIP archive.");
    }
  });
}

export function contentTypeForPath(path: string): string {
  const extension = path.split(".").pop()?.toLowerCase();
  const contentTypes: Record<string, string> = {
    html: "text/html; charset=utf-8",
    css: "text/css; charset=utf-8",
    js: "text/javascript; charset=utf-8",
    mjs: "text/javascript; charset=utf-8",
    json: "application/json",
    wasm: "application/wasm",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    svg: "image/svg+xml",
    webp: "image/webp",
    avif: "image/avif",
    ico: "image/x-icon",
    mp3: "audio/mpeg",
    ogg: "audio/ogg",
    wav: "audio/wav",
    mp4: "video/mp4",
    webm: "video/webm",
    txt: "text/plain; charset=utf-8",
    xml: "application/xml",
    pdf: "application/pdf",
  };
  return (extension && contentTypes[extension]) || "application/octet-stream";
}
