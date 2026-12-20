import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { requireAdmin } from "./_shared/auth.mts";
import { errorJson, json } from "./_shared/http.mts";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB (fits safely inside Netlify Functions payload limit)

function detectImageType(buf: Uint8Array): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { mime: "image/png", ext: "png" };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { mime: "image/gif", ext: "gif" };
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export default async (req: Request) => {
  if (req.method !== "POST") return errorJson("Method not allowed", 405);

  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  try {
    const form = await req.formData();
    const file = form.get("file");
    const folderRaw = String(form.get("folder") || "media").toLowerCase();
    const folder = folderRaw === "sketches" || folderRaw === "applications" ? folderRaw : "media";

    if (!(file instanceof File)) {
      return errorJson("No image file provided.", 400);
    }
    if (file.size === 0) {
      return errorJson("Uploaded file is empty.", 400);
    }
    if (file.size > MAX_BYTES) {
      return errorJson("Image is too large (max 4 MB). Please pick a smaller image.", 413);
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detected = detectImageType(bytes);
    if (!detected) {
      return errorJson("Unsupported file format. Please upload a JPG, PNG, WebP, or GIF image.", 400);
    }

    const key = `${folder}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${detected.ext}`;
    const store = getStore({ name: "portfolio-media", consistency: "strong" });
    await store.set(key, arrayBuffer, {
      metadata: {
        contentType: detected.mime,
        originalName: file.name.slice(0, 120),
        uploadedBy: auth.user.email ?? auth.user.id,
        uploadedAt: new Date().toISOString(),
      },
    });

    return json({ ok: true, key, url: `/api/media/${key}`, contentType: detected.mime }, 201);
  } catch (err) {
    console.error("POST /api/admin/upload failed:", err);
    return errorJson("Upload failed. Please try again.", 500);
  }
};

export const config: Config = {
  path: "/api/admin/upload",
  method: "POST",
};
