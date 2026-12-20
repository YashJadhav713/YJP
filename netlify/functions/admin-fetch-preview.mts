import type { Config } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import { cleanText, errorJson, isSafePublicUrl, json, parseJsonBody } from "./_shared/http.mts";

function extractMeta(html: string, names: string[]): string | null {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const r1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i");
    const r2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i");
    const m = html.match(r1) || html.match(r2);
    if (m?.[1]) return m[1].trim();
  }
  return null;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

async function fetchHtmlSafely(startUrl: URL): Promise<{ html: string; finalUrl: URL } | null> {
  let current = startUrl;
  for (let hop = 0; hop < 3; hop++) {
    const res = await fetch(current.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      headers: {
        "user-agent": "PortfolioPreviewBot/1.0 (+https://portfolio203.netlify.app)",
        accept: "text/html,application/xhtml+xml",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) return null;
      const nextUrl = isSafePublicUrl(new URL(location, current).toString());
      if (!nextUrl) return null;
      current = nextUrl;
      continue;
    }

    if (!res.ok) return null;
    const ctype = (res.headers.get("content-type") || "").toLowerCase();
    if (!ctype.includes("text/html") && !ctype.includes("application/xhtml")) return null;

    // Read up to 256 KB
    const reader = res.body?.getReader();
    if (!reader) return null;
    const decoder = new TextDecoder("utf-8", { fatal: false });
    let html = "";
    let total = 0;
    while (total < 262144) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (html.toLowerCase().includes("</head>")) break;
    }
    reader.cancel().catch(() => {});
    return { html, finalUrl: current };
  }
  return null;
}

export default async (req: Request) => {
  if (req.method !== "POST") return errorJson("Method not allowed", 405);

  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  const body = await parseJsonBody(req);
  if (!body) return errorJson("Invalid JSON body", 400);

  const rawUrl = cleanText(body.url, 1000);
  const safeUrl = isSafePublicUrl(rawUrl);
  if (!safeUrl) {
    return errorJson("Please enter a valid public https:// or http:// URL.", 400);
  }

  try {
    const result = await fetchHtmlSafely(safeUrl);
    if (!result) {
      return json({ ok: false, imageUrl: null, title: null, description: null, message: "No preview tags found at that URL — please upload a screenshot image below." });
    }

    const rawImage = extractMeta(result.html, ["og:image", "og:image:secure_url", "twitter:image", "twitter:image:src"]);
    let imageUrl: string | null = null;
    if (rawImage) {
      const resolved = isSafePublicUrl(new URL(decodeEntities(rawImage), result.finalUrl).toString());
      if (resolved) imageUrl = resolved.toString();
    }

    const rawTitle = extractMeta(result.html, ["og:title", "twitter:title"]);
    const fallbackTitle = result.html.match(/<title[^>]*>([^<]{1,140})<\/title>/i)?.[1]?.trim() ?? null;
    const rawDesc = extractMeta(result.html, ["og:description", "twitter:description", "description"]);

    return json({
      ok: true,
      imageUrl,
      title: rawTitle ? decodeEntities(rawTitle) : fallbackTitle ? decodeEntities(fallbackTitle) : null,
      description: rawDesc ? decodeEntities(rawDesc) : null,
    });
  } catch (err) {
    console.warn("fetch-preview failed:", err);
    return json({
      ok: false,
      imageUrl: null,
      title: null,
      description: null,
      message: "Could not fetch preview automatically — you can upload a screenshot directly.",
    });
  }
};

export const config: Config = {
  path: "/api/admin/fetch-preview",
  method: "POST",
};
