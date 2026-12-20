import type { Config } from "@netlify/functions";
import { getDb, type MessageRow } from "./_shared/db.mts";
import { cleanOptionalText, cleanText, errorJson, isValidEmail, json, parseJsonBody } from "./_shared/http.mts";

export default async (req: Request) => {
  if (req.method !== "POST") {
    return errorJson("Method not allowed", 405);
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return errorJson("Invalid JSON request body", 400);
  }

  const name = cleanText(body.name, 120);
  const email = cleanText(body.email, 160);
  const phone = cleanOptionalText(body.phone, 40);
  const subject = cleanText(body.subject, 160);
  const message = cleanText(body.message, 3000);

  if (name.length < 2) return errorJson("Please enter your name.", 400);
  if (!isValidEmail(email)) return errorJson("Please enter a valid email address.", 400);
  if (subject.length < 2) return errorJson("Please enter a subject.", 400);
  if (message.length < 5) return errorJson("Please enter a short message.", 400);

  try {
    const db = getDb();
    const [saved] = await db.sql<MessageRow>`
      INSERT INTO messages (name, email, phone, subject, message)
      VALUES (${name}, ${email}, ${phone}, ${subject}, ${message})
      RETURNING id, name, subject, created_at
    `;
    return json({ ok: true, message: saved }, 201);
  } catch (err) {
    console.error("POST /api/messages failed:", err);
    return errorJson("Could not send message right now.", 500);
  }
};

export const config: Config = {
  path: "/api/messages",
  method: "POST",
};
