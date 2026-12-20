import type { Config, Context } from "@netlify/functions";
import { requireAdmin } from "./_shared/auth.mts";
import type { MessageRow } from "./_shared/db.mts";
import { deleteMessage, listMessages, updateMessageStatus } from "./_shared/store.mts";
import { cleanText, errorJson, json, parseJsonBody } from "./_shared/http.mts";

const VALID_STATUSES = new Set(["unread", "replied", "archived"]);

export default async (req: Request, context: Context) => {
  const auth = await requireAdmin(req);
  if (auth.response) return auth.response;

  const idParam = context.params.id;

  try {
    if (req.method === "GET") {
      const messages = await listMessages();
      return json({ messages });
    }

    if (req.method === "PATCH") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid message ID", 400);
      const body = await parseJsonBody(req);
      if (!body) return errorJson("Invalid JSON body", 400);
      const status = cleanText(body.status, 20);
      if (!VALID_STATUSES.has(status)) return errorJson("Invalid status", 400);

      const updated = await updateMessageStatus(id, status as MessageRow["status"]);
      if (!updated) return errorJson("Message not found", 404);
      return json({ ok: true, message: updated });
    }

    if (req.method === "DELETE") {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id <= 0) return errorJson("Invalid message ID", 400);
      const ok = await deleteMessage(id);
      if (!ok) return errorJson("Message not found", 404);
      return json({ ok: true, deletedId: id });
    }

    return errorJson("Method not allowed", 405);
  } catch (err) {
    console.error("admin-messages error:", err);
    return errorJson("Storage error handling messages", 500);
  }
};

export const config: Config = {
  path: ["/api/admin/messages", "/api/admin/messages/:id"],
  method: ["GET", "PATCH", "DELETE"],
};
