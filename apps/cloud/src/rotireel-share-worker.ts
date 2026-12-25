import { sharedFile } from "./shared-file";

export interface Env {
  SHARES_BUCKET: R2Bucket;
}

const SHARE_TTL_MS = 24 * 60 * 60 * 1000;
const PRODUCTION_ORIGIN = "https://video.dtplay.site";
const SHARE_ID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function safeShareOrigin(value: string | null): string {
  if (!value) return PRODUCTION_ORIGIN;

  try {
    const candidate = new URL(value);
    const host = candidate.hostname.toLowerCase();
    const allowedHost =
      host === "video.dtplay.site" ||
      host === "rotireel.pages.dev" ||
      host.endsWith(".rotireel.pages.dev");

    if (
      candidate.protocol === "https:" &&
      !candidate.username &&
      !candidate.password &&
      allowedHost
    ) {
      return candidate.origin;
    }
  } catch {
    // Keep the production host when the gateway header is malformed.
  }

  return PRODUCTION_ORIGIN;
}

function shareKey(id: string): string {
  return "shares/" + id;
}

async function uploadShare(request: Request, env: Env): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "A multipart form with a file is required" }, 400);
  }

  // Cloudflare Workers exposes a FormDataEntryValue type that can omit File in some type bundles.
  const file = form.get("file") as unknown as File | null;
  if (!file || typeof file.stream !== "function") {
    return json({ error: "No file provided" }, 400);
  }

  try {
    const attachment = sharedFile(file.name, file.type);
    const shareId = crypto.randomUUID();
    const expiresAt = Date.now() + SHARE_TTL_MS;

    await env.SHARES_BUCKET.put(shareKey(shareId), file.stream(), {
      httpMetadata: { contentType: attachment.type },
      customMetadata: {
        filename: attachment.name,
        expiresAt: String(expiresAt),
        size: String(file.size),
      },
    });

    const origin = safeShareOrigin(request.headers.get("X-Share-Base-Url"));
    return json(
      {
        shareId,
        shareUrl: origin + "/#/share/" + shareId,
        expiresAt,
      },
      201,
    );
  } catch (error) {
    console.error("RotiReel share upload failed", error);
    return json({ error: "Failed to upload file for sharing" }, 500);
  }
}

function isExpired(metadata: Record<string, string> | undefined): boolean {
  const expiresAt = Number(metadata?.expiresAt ?? 0);
  return !Number.isFinite(expiresAt) || expiresAt <= Date.now();
}

async function getShareInfo(id: string, env: Env): Promise<Response> {
  try {
    const object = await env.SHARES_BUCKET.head(shareKey(id));
    if (!object) return json({ error: "Share not found" }, 404);

    if (isExpired(object.customMetadata)) {
      await env.SHARES_BUCKET.delete(shareKey(id));
      return json({ error: "Share link has expired" }, 410);
    }

    const expiresAt = Number(object.customMetadata?.expiresAt);
    const attachment = sharedFile(
      object.customMetadata?.filename,
      object.httpMetadata?.contentType,
    );

    return json({
      shareId: id,
      filename: attachment.name,
      size: Number(object.customMetadata?.size ?? object.size),
      expiresAt,
      expiresIn: Math.floor((expiresAt - Date.now()) / 1000 / 60),
    });
  } catch (error) {
    console.error("RotiReel share lookup failed", error);
    return json({ error: "Failed to get share info" }, 500);
  }
}

async function downloadShare(id: string, env: Env): Promise<Response> {
  try {
    const object = await env.SHARES_BUCKET.get(shareKey(id));
    if (!object) return json({ error: "Share not found" }, 404);

    if (isExpired(object.customMetadata)) {
      await env.SHARES_BUCKET.delete(shareKey(id));
      return json({ error: "Share link has expired" }, 410);
    }

    const attachment = sharedFile(
      object.customMetadata?.filename,
      object.httpMetadata?.contentType,
    );

    return new Response(object.body, {
      headers: {
        "Content-Type": attachment.type,
        "Content-Disposition": "attachment; filename=\"" + attachment.name + "\"",
        "Content-Length": String(object.size),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("RotiReel share download failed", error);
    return json({ error: "Failed to download share" }, 500);
  }
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/shares") {
      if (request.method !== "POST") {
        return json({ error: "Method not allowed" }, 405);
      }
      return uploadShare(request, env);
    }

    const match = path.match(/^\/shares\/([^/]+)(\/download)?$/);
    if (!match || !SHARE_ID_PATTERN.test(match[1])) {
      return json({ error: "Not found" }, 404);
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    return match[2]
      ? downloadShare(match[1], env)
      : getShareInfo(match[1], env);
  },
};

export default worker;
