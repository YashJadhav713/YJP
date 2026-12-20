import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { errorJson } from "./http.mts";

export const SESSION_COOKIE_NAME = "yj_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionUser {
  id: string;
  username: string;
  email: string;
  name: string;
  role: "admin";
  roles: string[];
}

function getSessionSecret(): string | null {
  const s = Netlify.env.get("ADMIN_SESSION_SECRET");
  return s && s.length >= 16 ? s : null;
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function safeStringEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b));
}

export function verifySameOrigin(req: Request): Response | null {
  const origin = req.headers.get("origin");
  if (!origin) return null; // same-origin navigation/CLI without Origin header
  try {
    const expected = new URL(req.url).origin;
    if (origin !== expected) {
      return errorJson("Forbidden: cross-origin request rejected.", 403);
    }
    return null;
  } catch {
    return errorJson("Forbidden: invalid origin.", 403);
  }
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = Netlify.env.get("ADMIN_USERNAME")?.trim();
  const storedHash = Netlify.env.get("ADMIN_PASSWORD_HASH")?.trim();
  const plainFallback = Netlify.env.get("ADMIN_PASSWORD");

  if (!expectedUser || (!storedHash && !plainFallback)) {
    return false;
  }

  const userMatch = safeStringEqual(username.trim(), expectedUser);
  let passMatch = false;

  if (storedHash && storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length === 3 && parts[1] && parts[2]) {
      const salt = parts[1];
      const expectedHex = parts[2];
      const derived = scryptSync(password, salt, expectedHex.length / 2);
      const expectedBuf = Buffer.from(expectedHex, "hex");
      if (derived.length === expectedBuf.length) {
        passMatch = timingSafeEqual(derived, expectedBuf);
      }
    }
  } else if (plainFallback) {
    passMatch = safeStringEqual(password, plainFallback);
  }

  return userMatch && passMatch;
}

function signPayload(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

export function createSessionCookie(req: Request, username: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: username, role: "admin", iat: now, exp: now + SESSION_TTL_SECONDS };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(payloadB64, secret);
  const token = `${payloadB64}.${sig}`;

  const isHttps = new URL(req.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
}

export function clearSessionCookie(req: Request): string {
  const isHttps = new URL(req.url).protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`;
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export function getSessionUser(req: Request): AdminSessionUser | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const token = readCookie(req, SESSION_COOKIE_NAME);
  if (!token) return null;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64, secret);
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      sub?: unknown;
      role?: unknown;
      exp?: unknown;
    };
    const now = Math.floor(Date.now() / 1000);
    if (
      payload.role !== "admin" ||
      typeof payload.sub !== "string" ||
      !payload.sub ||
      typeof payload.exp !== "number" ||
      payload.exp <= now
    ) {
      return null;
    }

    return {
      id: payload.sub,
      username: payload.sub,
      email: payload.sub,
      name: payload.sub,
      role: "admin",
      roles: ["admin"],
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(
  req: Request
): Promise<{ user: AdminSessionUser; response?: never } | { user?: never; response: Response }> {
  const user = getSessionUser(req);
  if (!user) {
    return { response: errorJson("Authentication required. Please sign in with your Admin ID and password.", 401) };
  }
  return { user };
}
