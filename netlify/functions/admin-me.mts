import type { Config } from "@netlify/functions";
import { getSessionUser } from "./_shared/auth.mts";
import { errorJson, json } from "./_shared/http.mts";

export default async (req: Request) => {
  if (req.method !== "GET") return errorJson("Method not allowed", 405);

  const user = getSessionUser(req);
  if (!user) {
    return json({ authenticated: false, user: null }, 401);
  }
  return json({ authenticated: true, user: { username: user.username, role: user.role } });
};

export const config: Config = {
  path: "/api/admin/me",
  method: "GET",
};
