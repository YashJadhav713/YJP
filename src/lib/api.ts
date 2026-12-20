import type {
  AdminStats,
  ApplicationItem,
  GiniAction,
  MessageRecord,
  MessageStatus,
  OrderRecord,
  OrderStatus,
  PlanType,
  PortfolioPayload,
  SketchItem,
} from "../types";

async function parseResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchPortfolio(): Promise<PortfolioPayload> {
  const res = await fetch("/api/portfolio", { headers: { accept: "application/json" } });
  return parseResponse<PortfolioPayload>(res);
}

export async function submitOrder(payload: {
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  plan_type: PlanType;
  plan_tier: string;
  price_label?: string;
  preferred_call_slot?: string;
  project_details?: string;
  source?: "order_form" | "gini_assistant" | "pricing_cta";
}): Promise<{ ok: boolean; order: OrderRecord }> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function submitMessage(payload: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean }> {
  const res = await fetch("/api/messages", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function askGini(
  message: string,
  history: Array<{ role: "user" | "assistant"; text: string }>
): Promise<{ reply: string; action: GiniAction | null; aiPowered: boolean; notice?: string }> {
  const res = await fetch("/api/gini", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message, history }),
  });
  return parseResponse(res);
}

// --- Admin APIs (Protected server-side by HttpOnly signed session cookie) ---

export async function adminCheckSession(): Promise<{ authenticated: boolean; user: { username: string; role: string } | null }> {
  const res = await fetch("/api/admin/me", { credentials: "same-origin" });
  if (res.status === 401) return { authenticated: false, user: null };
  return parseResponse(res);
}

export async function adminLogin(
  username: string,
  password: string
): Promise<{ ok: boolean; user: { username: string; role: string } }> {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return parseResponse(res);
}

export async function adminLogout(): Promise<{ ok: boolean }> {
  const res = await fetch("/api/admin/logout", {
    method: "POST",
    credentials: "same-origin",
  });
  return parseResponse(res);
}

export async function adminFetchStats(): Promise<AdminStats> {
  const res = await fetch("/api/admin/stats", { credentials: "same-origin" });
  return parseResponse(res);
}

export async function adminFetchOrders(params?: {
  status?: string;
  plan_type?: string;
  q?: string;
}): Promise<{ orders: OrderRecord[] }> {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  if (params?.plan_type && params.plan_type !== "all") qs.set("plan_type", params.plan_type);
  if (params?.q) qs.set("q", params.q);
  const res = await fetch(`/api/admin/orders${qs.toString() ? `?${qs}` : ""}`, {
    credentials: "same-origin",
  });
  return parseResponse(res);
}

export async function adminUpdateOrder(
  id: number,
  updates: { status?: OrderStatus; admin_notes?: string; preferred_call_slot?: string }
): Promise<{ ok: boolean; order: OrderRecord }> {
  const res = await fetch(`/api/admin/orders/${id}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(updates),
  });
  return parseResponse(res);
}

export async function adminDeleteOrder(id: number): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/orders/${id}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  return parseResponse(res);
}

export async function adminFetchMessages(): Promise<{ messages: MessageRecord[] }> {
  const res = await fetch("/api/admin/messages", { credentials: "same-origin" });
  return parseResponse(res);
}

export async function adminUpdateMessage(id: number, status: MessageStatus): Promise<{ ok: boolean; message: MessageRecord }> {
  const res = await fetch(`/api/admin/messages/${id}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return parseResponse(res);
}

export async function adminDeleteMessage(id: number): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/messages/${id}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  return parseResponse(res);
}

export async function adminFetchSketches(): Promise<{ sketches: SketchItem[] }> {
  const res = await fetch("/api/admin/sketches", { credentials: "same-origin" });
  return parseResponse(res);
}

export async function adminSaveSketch(
  data: Partial<SketchItem> & { title: string; category: string; image_url: string },
  id?: number
): Promise<{ ok: boolean; sketch: SketchItem }> {
  const res = await fetch(id ? `/api/admin/sketches/${id}` : "/api/admin/sketches", {
    method: id ? "PUT" : "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  return parseResponse(res);
}

export async function adminDeleteSketch(id: number): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/sketches/${id}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  return parseResponse(res);
}

export async function adminFetchApplications(): Promise<{ applications: ApplicationItem[] }> {
  const res = await fetch("/api/admin/applications", { credentials: "same-origin" });
  return parseResponse(res);
}

export async function adminSaveApplication(
  data: Partial<ApplicationItem> & { title: string; description: string },
  id?: number
): Promise<{ ok: boolean; application: ApplicationItem }> {
  const res = await fetch(id ? `/api/admin/applications/${id}` : "/api/admin/applications", {
    method: id ? "PUT" : "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  return parseResponse(res);
}

export async function adminDeleteApplication(id: number): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/admin/applications/${id}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  return parseResponse(res);
}

async function compressImageClientSide(file: File, maxDim = 1600): Promise<File> {
  if (file.type === "image/gif" || file.size < 450 * 1024) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const base = file.name.replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${base}.webp`, { type: "image/webp" }));
        },
        "image/webp",
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function adminUploadImage(
  file: File,
  folder: "sketches" | "applications"
): Promise<{ ok: boolean; url: string; key: string }> {
  const optimized = await compressImageClientSide(file);
  const fd = new FormData();
  fd.append("file", optimized);
  fd.append("folder", folder);
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    credentials: "same-origin",
    body: fd,
  });
  return parseResponse(res);
}

export async function adminFetchLinkPreview(url: string): Promise<{
  ok: boolean;
  imageUrl: string | null;
  title: string | null;
  description: string | null;
  message?: string;
}> {
  const res = await fetch("/api/admin/fetch-preview", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url }),
  });
  return parseResponse(res);
}
