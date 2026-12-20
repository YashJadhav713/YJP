import type { Config, Context } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import { getDb, type OrderRow } from "./_shared/db.mts";
import { cleanOptionalText, cleanText, errorJson, json, parseJsonBody } from "./_shared/http.mts";

const VALID_STATUSES = new Set(["new", "call_scheduled", "in_progress", "completed", "archived"]);

export default async (req: Request, context: Context) => {
  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  const db = getDb();
  const idParam = context.params.id;

  try {
    if (req.method === "GET") {
      const url = new URL(req.url);
      const status = url.searchParams.get("status") || "all";
      const planType = url.searchParams.get("plan_type") || "all";
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();

      const rows = await db.sql<OrderRow>`
        SELECT * FROM orders ORDER BY created_at DESC LIMIT 500
      `;

      const filtered = rows.filter((r) => {
        if (status !== "all" && r.status !== status) return false;
        if (planType !== "all" && r.plan_type !== planType) return false;
        if (q) {
          const hay = [
            r.order_ref,
            r.customer_name,
            r.customer_email ?? "",
            r.customer_phone ?? "",
            r.plan_tier,
            r.project_details ?? "",
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      return json({ orders: filtered });
    }

    if (req.method === "PATCH") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid order ID", 400);
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);

      const status = cleanText(body.status, 30);
      const adminNotes = body.admin_notes === undefined ? undefined : cleanOptionalText(body.admin_notes, 2000);
      const preferredCallSlot =
        body.preferred_call_slot === undefined ? undefined : cleanOptionalText(body.preferred_call_slot, 120);

      const [existing] = await db.sql<OrderRow>`SELECT * FROM orders WHERE id = ${id}`;
      if (!existing) return errorJson("Order not found", 404);

      const nextStatus = status && VALID_STATUSES.has(status) ? status : existing.status;
      const nextNotes = adminNotes === undefined ? existing.admin_notes : adminNotes;
      const nextSlot = preferredCallSlot === undefined ? existing.preferred_call_slot : preferredCallSlot;

      const [updated] = await db.sql<OrderRow>`
        UPDATE orders
        SET status = ${nextStatus},
            admin_notes = ${nextNotes},
            preferred_call_slot = ${nextSlot},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return json({ ok: true, order: updated });
    }

    if (req.method === "DELETE") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid order ID", 400);
      const deleted = await db.sql<OrderRow>`DELETE FROM orders WHERE id = ${id} RETURNING id`;
      if (deleted.length === 0) return errorJson("Order not found", 404);
      return json({ ok: true, deletedId: id });
    }

    return errorJson("Method not allowed", 405);
  } catch (err) {
    console.error("admin-orders error:", err);
    return errorJson("Database error handling orders", 500);
  }
};

export const config: Config = {
  path: ["/api/admin/orders", "/api/admin/orders/:id"],
  method: ["GET", "PATCH", "DELETE"],
};
