import type { Config } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import { getStorageMode, listApplications, listMessages, listOrders, listSketches } from "./_shared/store.mts";
import { errorJson, json } from "./_shared/http.mts";

export default async (req: Request) => {
  if (req.method !== "GET") return errorJson("Method not allowed", 405);

  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  try {
    const [orders, messages, sketches, applications] = await Promise.all([
      listOrders(),
      listMessages(),
      listSketches(),
      listApplications(),
    ]);

    return json({
      admin: { email: auth.user.username, name: auth.user.username, roles: auth.user.roles },
      storageMode: getStorageMode(),
      orders: {
        total: orders.length,
        new_count: orders.filter((o) => o.status === "new").length,
        call_scheduled_count: orders.filter((o) => o.status === "call_scheduled").length,
        sketch_count: orders.filter((o) => o.plan_type === "sketch").length,
        website_count: orders.filter((o) => o.plan_type === "website").length,
      },
      messages: {
        total: messages.length,
        unread_count: messages.filter((m) => m.status === "unread").length,
      },
      sketches: { total: sketches.length },
      applications: { total: applications.length },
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
