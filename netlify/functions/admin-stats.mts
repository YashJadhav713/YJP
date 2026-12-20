import type { Config } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import { getDb } from "./_shared/db.mts";
import { errorJson, json } from "./_shared/http.mts";

export default async (req: Request) => {
  if (req.method !== "GET") return errorJson("Method not allowed", 405);

  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  try {
    const db = getDb();
    const [orderStats] = await db.sql<{
      total: number;
      new_count: number;
      call_scheduled_count: number;
      sketch_count: number;
      website_count: number;
    }>`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'new')::int AS new_count,
        COUNT(*) FILTER (WHERE status = 'call_scheduled')::int AS call_scheduled_count,
        COUNT(*) FILTER (WHERE plan_type = 'sketch')::int AS sketch_count,
        COUNT(*) FILTER (WHERE plan_type = 'website')::int AS website_count
      FROM orders
    `;

    const [msgStats] = await db.sql<{ total: number; unread_count: number }>`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'unread')::int AS unread_count
      FROM messages
    `;

    const [sketchStats] = await db.sql<{ total: number }>`SELECT COUNT(*)::int AS total FROM sketches`;
    const [appStats] = await db.sql<{ total: number }>`SELECT COUNT(*)::int AS total FROM applications`;

    return json({
      admin: { email: auth.user.email, name: auth.user.name, roles: auth.user.roles ?? [] },
      orders: orderStats,
      messages: msgStats,
      sketches: sketchStats,
      applications: appStats,
    });
  } catch (err) {
    console.error("GET /api/admin/stats failed:", err);
    return errorJson("Failed to load stats", 500);
  }
};

export const config: Config = {
  path: "/api/admin/stats",
  method: "GET",
};
