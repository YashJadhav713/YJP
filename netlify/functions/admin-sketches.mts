import type { Config, Context } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import { createSketch, deleteSketch, listSketches, updateSketch } from "./_shared/store.mts";
import {
  cleanOptionalText,
  cleanText,
  errorJson,
  isValidMediaOrHttpUrl,
  json,
  parseJsonBody,
} from "./_shared/http.mts";

export default async (req: Request, context: Context) => {
  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  const idParam = context.params.id;

  try {
    if (req.method === "GET") {
      const sketches = await listSketches();
      return json({ sketches });
    }

    if (req.method === "POST") {
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);

      const title = cleanText(body.title, 120);
      const category = cleanText(body.category, 60) || "Portraits";
      const description = cleanOptionalText(body.description, 1000);
      const medium = cleanOptionalText(body.medium, 100);
      const priceLabel = cleanOptionalText(body.price_label, 60);
      const imageUrl = cleanText(body.image_url, 1000);
      const featured = Boolean(body.featured);
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 50;

      if (title.length < 2) return errorJson("Sketch title is required.", 400);
      if (!imageUrl || !isValidMediaOrHttpUrl(imageUrl)) {
        return errorJson("Please provide a valid image link (https://...) or upload an image.", 400);
      }

      const sketch = await createSketch({
        title,
        category,
        description,
        medium,
        price_label: priceLabel,
        image_url: imageUrl,
        featured,
        sort_order: sortOrder,
      });
      return json({ ok: true, sketch }, 201);
    }

    if (req.method === "PUT") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid sketch ID", 400);
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);

      const title = body.title !== undefined ? cleanText(body.title, 120) : undefined;
      const imageUrl = body.image_url !== undefined ? cleanText(body.image_url, 1000) : undefined;
      if (title !== undefined && title.length < 2) return errorJson("Sketch title is required.", 400);
      if (imageUrl !== undefined && (!imageUrl || !isValidMediaOrHttpUrl(imageUrl))) {
        return errorJson("Please provide a valid image link or upload an image.", 400);
      }

      const sketch = await updateSketch(id, {
        ...(title !== undefined ? { title } : {}),
        ...(body.category !== undefined ? { category: cleanText(body.category, 60) || "Portraits" } : {}),
        ...(body.description !== undefined ? { description: cleanOptionalText(body.description, 1000) } : {}),
        ...(body.medium !== undefined ? { medium: cleanOptionalText(body.medium, 100) } : {}),
        ...(body.price_label !== undefined ? { price_label: cleanOptionalText(body.price_label, 60) } : {}),
        ...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
        ...(body.featured !== undefined ? { featured: Boolean(body.featured) } : {}),
        ...(body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
          ? { sort_order: Math.round(Number(body.sort_order)) }
          : {}),
      });
      if (!sketch) return errorJson("Sketch not found", 404);
      return json({ ok: true, sketch });
    }

    if (req.method === "DELETE") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid sketch ID", 400);
      const ok = await deleteSketch(id);
      if (!ok) return errorJson("Sketch not found", 404);
      return json({ ok: true, deletedId: id });
    }

    return errorJson("Method not allowed", 405);
  } catch (err) {
    console.error("admin-sketches error:", err);
    return errorJson("Storage error handling sketches", 500);
  }
};

export const config: Config = {
  path: ["/api/admin/sketches", "/api/admin/sketches/:id"],
  method: ["GET", "POST", "PUT", "DELETE"],
};
