import type { Config } from "@netlify/functions";
import { clearSessionCookie, verifySameOrigin } from "./_shared/auth.mts";
import { errorJson, json } from "./_shared/http.mts";

export default async (req: Request) => {
  if (req.method !== "POST") return errorJson("Method not allowed", 405);

  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  return json({ ok: true }, 200, { "set-cookie": clearSessionCookie(req) });
};

export const config: Config = {
  path: "/api/admin/logout",
  method: "POST",
};
