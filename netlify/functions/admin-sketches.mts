import type { Config, Context } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import { getDb, type SketchRow } from "./_shared/db.mts";
import {
  cleanOptionalText,
  cleanText,
  errorJson,
  isValidMediaOrHttpUrl,
  json,
  parseJsonBody,
  slugify,
} from "./_shared/http.mts";

export default async (req: Request, context: Context) => {
  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  const db = getDb();
  const idParam = context.params.id;

  try {
    if (req.method === "GET") {
      const sketches = await db.sql<SketchRow>`
        SELECT * FROM sketches ORDER BY sort_order ASC, created_at DESC
      `;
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

      const slug = slugify(title);
      const [sketch] = await db.sql<SketchRow>`
        INSERT INTO sketches (slug, title, category, description, medium, price_label, image_url, featured, sort_order)
        VALUES (${slug}, ${title}, ${category}, ${description}, ${medium}, ${priceLabel}, ${imageUrl}, ${featured}, ${sortOrder})
        RETURNING *
      `;
      return json({ ok: true, sketch }, 201);
    }

    if (req.method === "PUT") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid sketch ID", 400);
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);

      const [existing] = await db.sql<SketchRow>`SELECT * FROM sketches WHERE id = ${id}`;
      if (!existing) return errorJson("Sketch not found", 404);

      const title = body.title !== undefined ? cleanText(body.title, 120) : existing.title;
      const category = body.category !== undefined ? cleanText(body.category, 60) || "Portraits" : existing.category;
      const description = body.description !== undefined ? cleanOptionalText(body.description, 1000) : existing.description;
      const medium = body.medium !== undefined ? cleanOptionalText(body.medium, 100) : existing.medium;
      const priceLabel = body.price_label !== undefined ? cleanOptionalText(body.price_label, 60) : existing.price_label;
      const imageUrl = body.image_url !== undefined ? cleanText(body.image_url, 1000) : existing.image_url;
      const featured = body.featured !== undefined ? Boolean(body.featured) : existing.featured;
      const sortOrder =
        body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
          ? Math.round(Number(body.sort_order))
          : existing.sort_order;

      if (title.length < 2) return errorJson("Sketch title is required.", 400);
      if (!imageUrl || !isValidMediaOrHttpUrl(imageUrl)) {
        return errorJson("Please provide a valid image link or upload an image.", 400);
      }

      const [sketch] = await db.sql<SketchRow>`
        UPDATE sketches
        SET title = ${title},
            category = ${category},
            description = ${description},
            medium = ${medium},
            price_label = ${priceLabel},
            image_url = ${imageUrl},
            featured = ${featured},
            sort_order = ${sortOrder},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return json({ ok: true, sketch });
    }

    if (req.method === "DELETE") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid sketch ID", 400);
      const deleted = await db.sql<SketchRow>`DELETE FROM sketches WHERE id = ${id} RETURNING id`;
      if (deleted.length === 0) return errorJson("Sketch not found", 404);
      return json({ ok: true, deletedId: id });
    }

    return errorJson("Method not allowed", 405);
  } catch (err) {
    console.error("admin-sketches error:", err);
    return errorJson("Database error handling sketches", 500);
  }
};

export const config: Config = {
  path: ["/api/admin/sketches", "/api/admin/sketches/:id"],
  method: ["GET", "POST", "PUT", "DELETE"],
};
