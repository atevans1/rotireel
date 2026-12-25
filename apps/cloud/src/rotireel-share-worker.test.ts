import { describe, expect, it } from "vitest";
import worker, { type Env } from "./rotireel-share-worker";

interface StoredShare {
  bytes: Uint8Array;
  customMetadata: Record<string, string>;
  httpMetadata: Record<string, string>;
}

function createBucket() {
  const entries = new Map<string, StoredShare>();

  const bucket = {
    async put(
      key: string,
      value: unknown,
      options?: {
        customMetadata?: Record<string, string>;
        httpMetadata?: { contentType?: string };
      },
    ) {
      const bytes = new Uint8Array(
        await new Response(value as BodyInit).arrayBuffer(),
      );
      entries.set(key, {
        bytes,
        customMetadata: options?.customMetadata ?? {},
        httpMetadata: options?.httpMetadata ?? {},
      });
    },
    async head(key: string) {
      const saved = entries.get(key);
      if (!saved) return null;
      return {
        key,
        size: saved.bytes.byteLength,
        customMetadata: saved.customMetadata,
        httpMetadata: saved.httpMetadata,
      };
    },
    async get(key: string) {
      const saved = entries.get(key);
      if (!saved) return null;
      return {
        key,
        size: saved.bytes.byteLength,
        body: new Blob([saved.bytes]).stream(),
        customMetadata: saved.customMetadata,
        httpMetadata: saved.httpMetadata,
      };
    },
    async delete(key: string) {
      entries.delete(key);
    },
  } as unknown as R2Bucket;

  return { bucket, entries };
}

function makeEnv(bucket: R2Bucket): Env {
  return { SHARES_BUCKET: bucket };
}

describe("RotiReel share Worker", () => {
  it("uploads, describes, and downloads a shared file through the Pages host", async () => {
    const { bucket } = createBucket();
    const form = new FormData();
    form.append("file", new File(["video-bytes"], "My clip.mp4", { type: "video/mp4" }));

    const upload = await worker.fetch(
      new Request("https://share-service/shares", {
        method: "POST",
        headers: { "X-Share-Base-Url": "https://branch.rotireel.pages.dev" },
        body: form,
      }),
      makeEnv(bucket),
    );

    expect(upload.status).toBe(201);
    const uploaded = (await upload.json()) as {
      shareId: string;
      shareUrl: string;
      expiresAt: number;
    };
    expect(uploaded.shareId).toMatch(
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
    );
    expect(uploaded.shareUrl).toBe(
      "https://branch.rotireel.pages.dev/#/share/" + uploaded.shareId,
    );

    const infoResponse = await worker.fetch(
      new Request("https://share-service/shares/" + uploaded.shareId),
      makeEnv(bucket),
    );
    expect(infoResponse.status).toBe(200);
    const info = (await infoResponse.json()) as {
      filename: string;
      size: number;
      expiresAt: number;
    };
    expect(info.filename).toBe("My clip.mp4");
    expect(info.size).toBe("video-bytes".length);
    expect(info.expiresAt).toBe(uploaded.expiresAt);

    const download = await worker.fetch(
      new Request("https://share-service/shares/" + uploaded.shareId + "/download"),
      makeEnv(bucket),
    );
    expect(download.status).toBe(200);
    expect(await download.text()).toBe("video-bytes");
    expect(download.headers.get("Content-Disposition")).toContain("My clip.mp4");
  });

  it("never builds a share link on an untrusted host", async () => {
    const { bucket } = createBucket();
    const form = new FormData();
    form.append("file", new File(["x"], "clip.mp4", { type: "video/mp4" }));

    const response = await worker.fetch(
      new Request("https://share-service/shares", {
        method: "POST",
        headers: { "X-Share-Base-Url": "https://attacker.example" },
        body: form,
      }),
      makeEnv(bucket),
    );

    const result = (await response.json()) as { shareUrl: string };
    expect(result.shareUrl).toMatch(/^https:\/\/video\.dtplay\.site\/#\/share\//);
  });

  it("expires old shares and removes their R2 object", async () => {
    const { bucket, entries } = createBucket();
    const id = "9fb95d75-6f5d-455d-8e24-6f8d2a2fa9d1";
    entries.set("shares/" + id, {
      bytes: new Uint8Array([1]),
      customMetadata: {
        filename: "old.mp4",
        expiresAt: String(Date.now() - 1000),
        size: "1",
      },
      httpMetadata: { contentType: "video/mp4" },
    });

    const response = await worker.fetch(
      new Request("https://share-service/shares/" + id),
      makeEnv(bucket),
    );

    expect(response.status).toBe(410);
    expect(entries.has("shares/" + id)).toBe(false);
  });

  it("rejects invalid share IDs and unsupported methods", async () => {
    const { bucket } = createBucket();
    const env = makeEnv(bucket);

    expect(
      (await worker.fetch(
        new Request("https://share-service/shares/not-a-uuid"),
        env,
      )).status,
    ).toBe(404);

    expect(
      (await worker.fetch(
        new Request("https://share-service/shares", { method: "GET" }),
        env,
      )).status,
    ).toBe(405);
  });
});
