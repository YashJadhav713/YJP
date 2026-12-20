import type { Config } from "@netlify/functions";
import { createSessionCookie, verifyAdminCredentials, verifySameOrigin } from "./_shared/auth.mts";
import { cleanText, errorJson, json, parseJsonBody } from "./_shared/http.mts";

export default async (req: Request) => {
  if (req.method !== "POST") return errorJson("Method not allowed", 405);

  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const body = await parseJsonBody<{ username?: unknown; password?: unknown }>(req);
  if (!body) return errorJson("Invalid JSON body", 400);

  const username = cleanText(body.username, 120);
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";

  if (!username || !password) {
    return errorJson("Please enter both Login ID and Password.", 400);
  }

  if (!Netlify.env.get("ADMIN_USERNAME") || !Netlify.env.get("ADMIN_SESSION_SECRET")) {
    return errorJson("Admin authentication environment variables are not configured on the server.", 500);
  }

  const valid = verifyAdminCredentials(username, password);
  if (!valid) {
    return errorJson("Invalid Login ID or Password.", 401);
  }

  const cookie = createSessionCookie(req, username.trim());
  if (!cookie) {
    return errorJson("Could not create admin session.", 500);
  }

  return json(
    { ok: true, user: { username: username.trim(), role: "admin" } },
    200,
    { "set-cookie": cookie }
  );
};

export const config: Config = {
  path: "/api/admin/login",
  method: "POST",
};
