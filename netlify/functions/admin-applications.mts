import type { Config, Context } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import { getDb, type ApplicationRow } from "./_shared/db.mts";
import {
  cleanOptionalText,
  cleanText,
  errorJson,
  isValidMediaOrHttpUrl,
  json,
  parseJsonBody,
  slugify,
} from "./_shared/http.mts";

const VALID_STATUSES = new Set(["Live", "In Progress", "Prototype"]);

function parseTechStack(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((s) => cleanText(s, 40))
      .filter(Boolean)
      .slice(0, 12);
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((s) => s.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

function validateOptionalExternalUrl(raw: string | null): boolean {
  if (!raw) return true;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export default async (req: Request, context: Context) => {
  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  const db = getDb();
  const idParam = context.params.id;

  try {
    if (req.method === "GET") {
      const applications = await db.sql<ApplicationRow>`
        SELECT * FROM applications ORDER BY sort_order ASC, created_at DESC
      `;
      return json({ applications });
    }

    if (req.method === "POST") {
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);

      const title = cleanText(body.title, 120);
      const description = cleanText(body.description, 1500);
      const appUrl = cleanOptionalText(body.app_url, 1000);
      const repoUrl = cleanOptionalText(body.repo_url, 1000);
      const imageUrl = cleanOptionalText(body.image_url, 1000);
      const techStack = parseTechStack(body.tech_stack);
      const statusRaw = cleanText(body.status, 30);
      const status = VALID_STATUSES.has(statusRaw) ? statusRaw : "Live";
      const featured = Boolean(body.featured);
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 50;

      if (title.length < 2) return errorJson("Application title is required.", 400);
      if (description.length < 5) return errorJson("Please enter a short description.", 400);
      if (!validateOptionalExternalUrl(appUrl)) return errorJson("App link must start with https:// or http://", 400);
      if (!validateOptionalExternalUrl(repoUrl)) return errorJson("Repository link must start with https:// or http://", 400);
      if (imageUrl && !isValidMediaOrHttpUrl(imageUrl)) {
        return errorJson("Preview image must be a valid URL or uploaded image.", 400);
      }

      const slug = slugify(title);
      const [application] = await db.sql<ApplicationRow>`
        INSERT INTO applications (slug, title, description, app_url, repo_url, image_url, tech_stack, status, featured, sort_order)
        VALUES (${slug}, ${title}, ${description}, ${appUrl}, ${repoUrl}, ${imageUrl}, ${techStack}, ${status}, ${featured}, ${sortOrder})
        RETURNING *
      `;
      return json({ ok: true, application }, 201);
    }

    if (req.method === "PUT") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid application ID", 400);
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);

      const [existing] = await db.sql<ApplicationRow>`SELECT * FROM applications WHERE id = ${id}`;
      if (!existing) return errorJson("Application not found", 404);

      const title = body.title !== undefined ? cleanText(body.title, 120) : existing.title;
      const description = body.description !== undefined ? cleanText(body.description, 1500) : existing.description;
      const appUrl = body.app_url !== undefined ? cleanOptionalText(body.app_url, 1000) : existing.app_url;
      const repoUrl = body.repo_url !== undefined ? cleanOptionalText(body.repo_url, 1000) : existing.repo_url;
      const imageUrl = body.image_url !== undefined ? cleanOptionalText(body.image_url, 1000) : existing.image_url;
      const techStack = body.tech_stack !== undefined ? parseTechStack(body.tech_stack) : existing.tech_stack;
      const statusRaw = body.status !== undefined ? cleanText(body.status, 30) : existing.status;
      const status = VALID_STATUSES.has(statusRaw) ? statusRaw : existing.status;
      const featured = body.featured !== undefined ? Boolean(body.featured) : existing.featured;
      const sortOrder =
        body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
          ? Math.round(Number(body.sort_order))
          : existing.sort_order;

      if (title.length < 2) return errorJson("Application title is required.", 400);
      if (!validateOptionalExternalUrl(appUrl)) return errorJson("App link must start with https:// or http://", 400);
      if (!validateOptionalExternalUrl(repoUrl)) return errorJson("Repository link must start with https:// or http://", 400);
      if (imageUrl && !isValidMediaOrHttpUrl(imageUrl)) {
        return errorJson("Preview image must be a valid URL or uploaded image.", 400);
      }

      const [application] = await db.sql<ApplicationRow>`
        UPDATE applications
        SET title = ${title},
            description = ${description},
            app_url = ${appUrl},
            repo_url = ${repoUrl},
            image_url = ${imageUrl},
            tech_stack = ${techStack},
            status = ${status},
            featured = ${featured},
            sort_order = ${sortOrder},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return json({ ok: true, application });
    }

    if (req.method === "DELETE") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid application ID", 400);
      const deleted = await db.sql<ApplicationRow>`DELETE FROM applications WHERE id = ${id} RETURNING id`;
      if (deleted.length === 0) return errorJson("Application not found", 404);
      return json({ ok: true, deletedId: id });
    }

    return errorJson("Method not allowed", 405);
  } catch (err) {
    console.error("admin-applications error:", err);
    return errorJson("Database error handling applications", 500);
  }
};

export const config: Config = {
  path: ["/api/admin/applications", "/api/admin/applications/:id"],
  method: ["GET", "POST", "PUT", "DELETE"],
};
