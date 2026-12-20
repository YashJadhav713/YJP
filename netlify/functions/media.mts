import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const SAFE_KEY = /^[a-zA-Z0-9._-]+$/;

export default async (req: Request, context: Context) => {
  if (req.method !== "GET") {
    return new Response("Method not allowed", { status: 405 });
  }

  const key = context.params.key ?? "";
  if (!key || key.length > 180 || !SAFE_KEY.test(key)) {
    return new Response("Invalid media key", { status: 400 });
  }

  try {
    const store = getStore({ name: "portfolio-media", consistency: "strong" });
    const entry = await store.getWithMetadata(key, { type: "arrayBuffer" });
    if (entry === null) {
      return new Response("Not found", { status: 404 });
    }

    const rawType = typeof entry.metadata?.contentType === "string" ? entry.metadata.contentType : "image/webp";
    const contentType = ALLOWED_TYPES.has(rawType) ? rawType : "application/octet-stream";

    return new Response(entry.data as ArrayBuffer, {
      status: 200,
      headers: {
        "content-type": contentType,
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'",
      },
    });
  } catch (err) {
    console.error("GET /api/media failed:", err);
    return new Response("Media unavailable", { status: 500 });
  }
};

export const config: Config = {
  path: "/api/media/:key",
  method: "GET",
};
