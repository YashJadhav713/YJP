import { getUser, type User } from "@netlify/identity";
import { errorJson } from "./http.mts";

export const DEFAULT_ADMIN_EMAIL = "yashj7351@gmail.com";

export function getAdminEmail(): string {
  return (Netlify.env.get("ADMIN_EMAIL") || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

export async function requireAdmin(): Promise<{ user: User; response?: never } | { user?: never; response: Response }> {
  const user = await getUser();
  if (!user) {
    return { response: errorJson("Authentication required. Please sign in to the Admin Panel.", 401) };
  }

  const adminEmail = getAdminEmail();
  const hasAdminRole = (Array.isArray(user.roles) && user.roles.includes("admin")) || user.role === "admin";
  const isConfirmedAdminEmail =
    typeof user.email === "string" &&
    !!user.confirmedAt &&
    user.email.trim().toLowerCase() === adminEmail;

  if (!hasAdminRole && !isConfirmedAdminEmail) {
    return { response: errorJson("Forbidden: admin access required.", 403) };
  }

  return { user };
}
