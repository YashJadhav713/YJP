import type { Config, Context } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import type { ApplicationRow } from "./_shared/db.mts";
import { createApplication, deleteApplication, listApplications, updateApplication } from "./_shared/store.mts";
import {
  cleanOptionalText,
  cleanText,
  errorJson,
  isValidMediaOrHttpUrl,
  json,
  parseJsonBody,
} from "./_shared/http.mts";

const VALID_STATUSES = new Set(["Live", "In Progress", "Prototype"]);

function parseTechStack(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((s) => cleanText(s, 40)).filter(Boolean).slice(0, 12);
  }
  if (typeof raw === "string") {
    return raw.split(",").map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 12);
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

  const idParam = context.params.id;

  try {
    if (req.method === "GET") {
      const applications = await listApplications();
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
      const status = (VALID_STATUSES.has(statusRaw) ? statusRaw : "Live") as ApplicationRow["status"];
      const featured = Boolean(body.featured);
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 50;

      if (title.length < 2) return errorJson("Application title is required.", 400);
      if (description.length < 5) return errorJson("Please enter a short description.", 400);
      if (!validateOptionalExternalUrl(appUrl)) return errorJson("App link must start with https:// or http://", 400);
      if (!validateOptionalExternalUrl(repoUrl)) return errorJson("Repository link must start with https:// or http://", 400);
      if (imageUrl && !isValidMediaOrHttpUrl(imageUrl)) {
        return errorJson("Preview image must be a valid URL or uploaded image.", 400);
      }

      const application = await createApplication({
        title,
        description,
        app_url: appUrl,
        repo_url: repoUrl,
        image_url: imageUrl,
        tech_stack: techStack,
        status,
        featured,
        sort_order: sortOrder,
      });
      return json({ ok: true, application }, 201);
    }

    if (req.method === "PUT") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid application ID", 400);
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);

      const title = body.title !== undefined ? cleanText(body.title, 120) : undefined;
      const appUrl = body.app_url !== undefined ? cleanOptionalText(body.app_url, 1000) : undefined;
      const repoUrl = body.repo_url !== undefined ? cleanOptionalText(body.repo_url, 1000) : undefined;
      const imageUrl = body.image_url !== undefined ? cleanOptionalText(body.image_url, 1000) : undefined;

      if (title !== undefined && title.length < 2) return errorJson("Application title is required.", 400);
      if (appUrl !== undefined && !validateOptionalExternalUrl(appUrl)) return errorJson("App link must start with https:// or http://", 400);
      if (repoUrl !== undefined && !validateOptionalExternalUrl(repoUrl)) return errorJson("Repository link must start with https:// or http://", 400);
      if (imageUrl !== undefined && imageUrl && !isValidMediaOrHttpUrl(imageUrl)) {
        return errorJson("Preview image must be a valid URL or uploaded image.", 400);
      }

      const statusRaw = body.status !== undefined ? cleanText(body.status, 30) : undefined;
      const application = await updateApplication(id, {
        ...(title !== undefined ? { title } : {}),
        ...(body.description !== undefined ? { description: cleanText(body.description, 1500) } : {}),
        ...(appUrl !== undefined ? { app_url: appUrl } : {}),
        ...(repoUrl !== undefined ? { repo_url: repoUrl } : {}),
        ...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
        ...(body.tech_stack !== undefined ? { tech_stack: parseTechStack(body.tech_stack) } : {}),
        ...(statusRaw && VALID_STATUSES.has(statusRaw) ? { status: statusRaw as ApplicationRow["status"] } : {}),
        ...(body.featured !== undefined ? { featured: Boolean(body.featured) } : {}),
        ...(body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
          ? { sort_order: Math.round(Number(body.sort_order)) }
          : {}),
      });
      if (!application) return errorJson("Application not found", 404);
      return json({ ok: true, application });
    }

    if (req.method === "DELETE") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid application ID", 400);
      const ok = await deleteApplication(id);
      if (!ok) return errorJson("Application not found", 404);
      return json({ ok: true, deletedId: id });
    }

    return errorJson("Method not allowed", 405);
  } catch (err) {
    console.error("admin-applications error:", err);
    return errorJson("Storage error handling applications", 500);
  }
};

export const config: Config = {
  path: ["/api/admin/applications", "/api/admin/applications/:id"],
  method: ["GET", "POST", "PUT", "DELETE"],
};
