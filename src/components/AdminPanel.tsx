import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  acceptInvite,
  getSettings,
  getUser,
  login,
  logout,
  oauthLogin,
  requestPasswordRecovery,
  updateUser,
  type AuthProvider,
  type CallbackResult,
  type Settings,
  type User,
} from "@netlify/identity";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  ImagePlus,
  Layers,
  LayoutDashboard,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Palette,
  Pencil,
  Phone,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  adminDeleteApplication,
  adminDeleteMessage,
  adminDeleteOrder,
  adminDeleteSketch,
  adminFetchApplications,
  adminFetchLinkPreview,
  adminFetchMessages,
  adminFetchOrders,
  adminFetchSketches,
  adminFetchStats,
  adminSaveApplication,
  adminSaveSketch,
  adminUpdateMessage,
  adminUpdateOrder,
  adminUploadImage,
} from "../lib/api";
import type {
  AdminStats,
  ApplicationItem,
  AppStatus,
  MessageRecord,
  MessageStatus,
  OrderRecord,
  OrderStatus,
  SketchItem,
} from "../types";

type AdminTab = "overview" | "orders" | "messages" | "sketches" | "applications";

interface AdminPanelProps {
  authCallbackResult: CallbackResult | null;
  onClearCallback: () => void;
  onClose: () => void;
  onPortfolioChanged: () => void;
}

function downloadOrdersCsv(orders: OrderRecord[]) {
  const headers = [
    "Order Ref",
    "Date",
    "Customer Name",
    "Phone",
    "Email",
    "Plan Type",
    "Plan Tier",
    "Price",
    "Call Slot",
    "Details",
    "Source",
    "Status",
    "Admin Notes",
  ];
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = orders.map((o) =>
    [
      o.order_ref,
      o.created_at,
      o.customer_name,
      o.customer_phone,
      o.customer_email,
      o.plan_type,
      o.plan_tier,
      o.price_label,
      o.preferred_call_slot,
      o.project_details,
      o.source,
      o.status,
      o.admin_notes,
    ]
      .map(escape)
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `yash-portfolio-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const OAUTH_LABELS: Record<string, string> = {
  google: "Google",
  github: "GitHub",
  gitlab: "GitLab",
  bitbucket: "Bitbucket",
  facebook: "Facebook",
};

export default function AdminPanel({
  authCallbackResult,
  onClearCallback,
  onClose,
  onPortfolioChanged,
}: AdminPanelProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Login / Invite / Recovery form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);

  // Dashboard states
  const [tab, setTab] = useState<AdminTab>("overview");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [sketches, setSketches] = useState<SketchItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Order filters
  const [orderSearch, setOrderSearch] = useState("");
  const [orderPlanFilter, setOrderPlanFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // Sketch form
  const [editingSketchId, setEditingSketchId] = useState<number | null>(null);
  const [skTitle, setSkTitle] = useState("");
  const [skCategory, setSkCategory] = useState("Portraits");
  const [skMedium, setSkMedium] = useState("Graphite on A4 Paper");
  const [skPrice, setSkPrice] = useState("From ₹2,000");
  const [skImageUrl, setSkImageUrl] = useState("");
  const [skDesc, setSkDesc] = useState("");
  const [skSort, setSkSort] = useState("10");
  const [skFeatured, setSkFeatured] = useState(false);
  const [skUploading, setSkUploading] = useState(false);
  const [skSaving, setSkSaving] = useState(false);
  const skFileRef = useRef<HTMLInputElement | null>(null);

  // Application form
  const [editingAppId, setEditingAppId] = useState<number | null>(null);
  const [appTitle, setAppTitle] = useState("");
  const [appDesc, setAppDesc] = useState("");
  const [appUrl, setAppUrl] = useState("");
  const [appRepoUrl, setAppRepoUrl] = useState("");
  const [appImageUrl, setAppImageUrl] = useState("");
  const [appTech, setAppTech] = useState("");
  const [appStatus, setAppStatus] = useState<AppStatus>("Live");
  const [appSort, setAppSort] = useState("10");
  const [appFeatured, setAppFeatured] = useState(true);
  const [appUploading, setAppUploading] = useState(false);
  const [appFetchingPreview, setAppFetchingPreview] = useState(false);
  const [appSaving, setAppSaving] = useState(false);
  const [appDragOver, setAppDragOver] = useState(false);
  const [skDragOver, setSkDragOver] = useState(false);
  const appFileRef = useRef<HTMLInputElement | null>(null);

  const isLocalhost = typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [u, s] = await Promise.all([
          getUser(),
          getSettings().catch(() => null),
        ]);
        if (!active) return;
        setUser(u);
        setSettings(s);
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadAll = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [st, ord, msg, sk, app] = await Promise.all([
        adminFetchStats(),
        adminFetchOrders(),
        adminFetchMessages(),
        adminFetchSketches(),
        adminFetchApplications(),
      ]);
      setStats(st);
      setOrders(ord.orders);
      setMessages(msg.messages);
      setSketches(sk.sketches);
      setApplications(app.applications);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Could not load admin database.");
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && authCallbackResult?.type !== "recovery") {
      void loadAll();
    }
  }, [user, authCallbackResult, loadAll]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      if (recoveryMode) {
        await requestPasswordRecovery(email);
        setAuthNotice("Recovery email sent! Check your inbox for the reset link.");
        setRecoveryMode(false);
      } else {
        const loggedIn = await login(email, password);
        setUser(loggedIn);
        setPassword("");
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleAcceptInvite(e: FormEvent) {
    e.preventDefault();
    if (!authCallbackResult?.token) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const created = await acceptInvite(authCallbackResult.token, password);
      setUser(created);
      setPassword("");
      onClearCallback();
      showToast("Admin account activated! Welcome, Yash.");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not accept invite.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleFinishRecovery(e: FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const updated = await updateUser({ password });
      setUser(updated);
      setPassword("");
      onClearCallback();
      showToast("Password updated!");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not reset password.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    await logout().catch(() => {});
    setUser(null);
    setStats(null);
    setOrders([]);
    setMessages([]);
  }

  async function handleOrderStatusChange(id: number, status: OrderStatus) {
    try {
      const res = await adminUpdateOrder(id, { status });
      setOrders((prev) => prev.map((o) => (o.id === id ? res.order : o)));
      void adminFetchStats().then(setStats).catch(() => {});
      showToast(`Order ${res.order.order_ref} updated to ${status.replace("_", " ")}.`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to update order.");
    }
  }

  async function handleOrderNotesSave(id: number, admin_notes: string) {
    try {
      const res = await adminUpdateOrder(id, { admin_notes });
      setOrders((prev) => prev.map((o) => (o.id === id ? res.order : o)));
      showToast("Admin notes saved.");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to save notes.");
    }
  }

  async function handleOrderDelete(id: number) {
    if (!window.confirm("Delete this order permanently?")) return;
    try {
      await adminDeleteOrder(id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      void adminFetchStats().then(setStats).catch(() => {});
      showToast("Order deleted.");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to delete order.");
    }
  }

  async function handleMessageStatus(id: number, status: MessageStatus) {
    try {
      const res = await adminUpdateMessage(id, status);
      setMessages((prev) => prev.map((m) => (m.id === id ? res.message : m)));
      void adminFetchStats().then(setStats).catch(() => {});
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to update message.");
    }
  }

  async function handleMessageDelete(id: number) {
    if (!window.confirm("Delete this message permanently?")) return;
    try {
      await adminDeleteMessage(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      void adminFetchStats().then(setStats).catch(() => {});
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to delete message.");
    }
  }

  function resetSketchForm() {
    setEditingSketchId(null);
    setSkTitle("");
    setSkCategory("Portraits");
    setSkMedium("Graphite on A4 Paper");
    setSkPrice("From ₹2,000");
    setSkImageUrl("");
    setSkDesc("");
    setSkSort("10");
    setSkFeatured(false);
  }

  function startEditSketch(s: SketchItem) {
    setEditingSketchId(s.id);
    setSkTitle(s.title);
    setSkCategory(s.category);
    setSkMedium(s.medium || "");
    setSkPrice(s.price_label || "");
    setSkImageUrl(s.image_url);
    setSkDesc(s.description || "");
    setSkSort(String(s.sort_order));
    setSkFeatured(s.featured);
  }

  async function uploadSketchFile(file: File) {
    setSkUploading(true);
    setDataError(null);
    try {
      const res = await adminUploadImage(file, "sketches");
      setSkImageUrl(res.url);
      showToast("Sketch image uploaded to cloud storage!");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Sketch upload failed.");
    } finally {
      setSkUploading(false);
    }
  }

  async function handleSaveSketch(e: FormEvent) {
    e.preventDefault();
    setSkSaving(true);
    setDataError(null);
    try {
      const payload = {
        title: skTitle,
        category: skCategory,
        medium: skMedium || null,
        price_label: skPrice || null,
        image_url: skImageUrl,
        description: skDesc || null,
        sort_order: Number(skSort) || 50,
        featured: skFeatured,
      };
      const res = await adminSaveSketch(payload, editingSketchId ?? undefined);
      setSketches((prev) =>
        editingSketchId ? prev.map((s) => (s.id === editingSketchId ? res.sketch : s)) : [res.sketch, ...prev]
      );
      resetSketchForm();
      onPortfolioChanged();
      void adminFetchStats().then(setStats).catch(() => {});
      showToast(editingSketchId ? "Sketch updated!" : "New sketch published live!");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to save sketch.");
    } finally {
      setSkSaving(false);
    }
  }

  async function handleDeleteSketch(id: number) {
    if (!window.confirm("Remove this sketch from your portfolio?")) return;
    try {
      await adminDeleteSketch(id);
      setSketches((prev) => prev.filter((s) => s.id !== id));
      onPortfolioChanged();
      void adminFetchStats().then(setStats).catch(() => {});
      showToast("Sketch removed.");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to delete sketch.");
    }
  }

  function resetAppForm() {
    setEditingAppId(null);
    setAppTitle("");
    setAppDesc("");
    setAppUrl("");
    setAppRepoUrl("");
    setAppImageUrl("");
    setAppTech("");
    setAppStatus("Live");
    setAppSort("10");
    setAppFeatured(true);
  }

  function startEditApp(a: ApplicationItem) {
    setEditingAppId(a.id);
    setAppTitle(a.title);
    setAppDesc(a.description);
    setAppUrl(a.app_url || "");
    setAppRepoUrl(a.repo_url || "");
    setAppImageUrl(a.image_url || "");
    setAppTech((a.tech_stack || []).join(", "));
    setAppStatus(a.status);
    setAppSort(String(a.sort_order));
    setAppFeatured(a.featured);
  }

  async function uploadAppFile(file: File) {
    setAppUploading(true);
    setDataError(null);
    try {
      const res = await adminUploadImage(file, "applications");
      setAppImageUrl(res.url);
      showToast("Application screenshot uploaded!");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Screenshot upload failed.");
    } finally {
      setAppUploading(false);
    }
  }

  async function handleAutoFetchPreview() {
    if (!appUrl.trim()) {
      setDataError("Paste your Application Link first, then click Auto-Fetch Preview.");
      return;
    }
    setAppFetchingPreview(true);
    setDataError(null);
    try {
      const res = await adminFetchLinkPreview(appUrl.trim());
      if (res.imageUrl) {
        setAppImageUrl(res.imageUrl);
        showToast("Preview image fetched from link!");
      } else {
        showToast(res.message || "No preview image found — use Upload Image below.");
      }
      if (!appTitle.trim() && res.title) setAppTitle(res.title);
      if (!appDesc.trim() && res.description) setAppDesc(res.description);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Preview fetch failed. You can upload an image directly.");
    } finally {
      setAppFetchingPreview(false);
    }
  }

  async function handleSaveApp(e: FormEvent) {
    e.preventDefault();
    setAppSaving(true);
    setDataError(null);
    try {
      const payload = {
        title: appTitle,
        description: appDesc,
        app_url: appUrl || null,
        repo_url: appRepoUrl || null,
        image_url: appImageUrl || null,
        tech_stack: appTech
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        status: appStatus,
        sort_order: Number(appSort) || 50,
        featured: appFeatured,
      };
      const res = await adminSaveApplication(payload, editingAppId ?? undefined);
      setApplications((prev) =>
        editingAppId ? prev.map((a) => (a.id === editingAppId ? res.application : a)) : [res.application, ...prev]
      );
      resetAppForm();
      onPortfolioChanged();
      void adminFetchStats().then(setStats).catch(() => {});
      showToast(editingAppId ? "Application updated!" : "Application added live!");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to save application.");
    } finally {
      setAppSaving(false);
    }
  }

  async function handleDeleteApp(id: number) {
    if (!window.confirm("Remove this application from your portfolio?")) return;
    try {
      await adminDeleteApplication(id);
      setApplications((prev) => prev.filter((a) => a.id !== id));
      onPortfolioChanged();
      void adminFetchStats().then(setStats).catch(() => {});
      showToast("Application removed.");
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to delete application.");
    }
  }

  const handleDrop = (
    e: DragEvent<HTMLDivElement>,
    uploader: (file: File) => void,
    setOver: (v: boolean) => void
  ) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploader(file);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>, uploader: (file: File) => void) => {
    const file = e.target.files?.[0];
    if (file) uploader(file);
    e.target.value = "";
  };

  const enabledOAuthProviders: AuthProvider[] = settings
    ? (Object.entries(settings.providers)
        .filter(([k, enabled]) => k !== "email" && enabled)
        .map(([k]) => k) as AuthProvider[])
    : [];

  const filteredOrders = orders.filter((o) => {
    if (orderPlanFilter !== "all" && o.plan_type !== orderPlanFilter) return false;
    if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase();
      return [o.order_ref, o.customer_name, o.customer_phone ?? "", o.customer_email ?? "", o.plan_tier, o.project_details ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  // Loading auth state
  if (authLoading) {
    return (
      <div className="admin-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 size={28} color="#e5be73" className="spin" />
      </div>
    );
  }

  // Invite token password setup
  if (authCallbackResult?.type === "invite" && authCallbackResult.token) {
    return (
      <div className="admin-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <div className="card" style={{ width: "min(100%, 440px)", padding: "2rem" }}>
          <div className="eyebrow">
            <ShieldCheck size={13} />
            <span>Admin Invite Setup</span>
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", margin: "0 0 0.5rem" }}>Create your password</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: "0 0 1.35rem" }}>
            Finish activating your invite-only Netlify Identity admin account for Yash&apos;s Portfolio.
          </p>
          <form onSubmit={handleAcceptInvite} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div className="field">
              <label htmlFor="inv-pass">New Admin Password</label>
              <input
                id="inv-pass"
                type="password"
                minLength={8}
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>
            {authError && <div className="alert alert-error">{authError}</div>}
            <button type="submit" className="btn btn-gold" disabled={authBusy}>
              {authBusy ? "Activating..." : "Activate Admin Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Password recovery callback
  if (authCallbackResult?.type === "recovery") {
    return (
      <div className="admin-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <div className="card" style={{ width: "min(100%, 440px)", padding: "2rem" }}>
          <div className="eyebrow">
            <ShieldCheck size={13} />
            <span>Password Reset</span>
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", margin: "0 0 0.5rem" }}>Set a new password</h1>
          <form onSubmit={handleFinishRecovery} style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
            <div className="field">
              <label htmlFor="rec-pass">New Password</label>
              <input
                id="rec-pass"
                type="password"
                minLength={8}
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new strong password"
              />
            </div>
            {authError && <div className="alert alert-error">{authError}</div>}
            <button type="submit" className="btn btn-gold" disabled={authBusy}>
              {authBusy ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Auth gate (Login screen)
  if (!user) {
    return (
      <div className="admin-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <div className="card" style={{ width: "min(100%, 460px)", padding: "2.2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <div className="eyebrow" style={{ marginBottom: 0 }}>
              <ShieldCheck size={13} />
              <span>Protected Admin Panel</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              <ArrowLeft size={14} />
              <span>Portfolio</span>
            </button>
          </div>

          <h1 style={{ fontFamily: "var(--font-display)", margin: "0 0 0.45rem", fontSize: "1.65rem" }}>
            {recoveryMode ? "Reset Admin Password" : "Admin Sign In"}
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: "0 0 1.4rem" }}>
            Access customer orders, call bookings, contact messages, sketches, and application uploads via invite-only
            Netlify Identity.
          </p>

          {isLocalhost && (
            <div className="alert alert-info" style={{ marginBottom: "1rem", fontSize: "0.82rem" }}>
              Netlify Identity runs only on deployed Netlify URLs (<code>portfolio203.netlify.app</code> or Deploy
              Previews), not on local dev.
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "0.95rem" }}>
            <div className="field">
              <label htmlFor="adm-email">Admin Email</label>
              <input
                id="adm-email"
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yashj7351@gmail.com"
              />
            </div>

            {!recoveryMode && (
              <div className="field">
                <label htmlFor="adm-pass">Password</label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            )}

            {authError && <div className="alert alert-error">{authError}</div>}
            {authNotice && <div className="alert alert-success">{authNotice}</div>}

            <button type="submit" className="btn btn-gold" disabled={authBusy}>
              {authBusy ? "Please wait..." : recoveryMode ? "Send Recovery Link" : "Sign In Securely"}
            </button>
          </form>

          {enabledOAuthProviders.length > 0 && !recoveryMode && (
            <div style={{ marginTop: "1.1rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              <div style={{ textAlign: "center", fontSize: "0.76rem", color: "var(--text-soft)" }}>or continue with</div>
              {enabledOAuthProviders.map((provider) => (
                <button
                  key={provider}
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => oauthLogin(provider)}
                >
                  Continue with {OAUTH_LABELS[provider] || provider}
                </button>
              ))}
            </div>
          )}

          <div style={{ marginTop: "1.15rem", textAlign: "center" }}>
            <button
              type="button"
              onClick={() => {
                setRecoveryMode((v) => !v);
                setAuthError(null);
                setAuthNotice(null);
              }}
              style={{ background: "none", border: "none", color: "var(--gold)", fontSize: "0.84rem" }}
            >
              {recoveryMode ? "Back to sign in" : "Forgot password?"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Admin Console
  return (
    <div className="admin-shell">
      <div className="container">
        <div className="admin-topbar">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
              <ShieldCheck size={20} color="#e5be73" />
              <h1 style={{ fontFamily: "var(--font-display)", fontSize: "1.35rem", margin: 0 }}>
                Yash Jadhav · Admin Console
              </h1>
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: 2 }}>
              Signed in as {user.email || user.id} · Global SQL Database Connected
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void loadAll()} disabled={dataLoading}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              <ArrowLeft size={14} />
              <span>View Portfolio</span>
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleSignOut()}>
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {toast && (
          <div className="alert alert-success" style={{ marginBottom: "1rem" }}>
            <CheckCircle2 size={17} />
            <span>{toast}</span>
          </div>
        )}
        {dataError && (
          <div className="alert alert-error" style={{ marginBottom: "1rem" }}>
            <span>{dataError}</span>
          </div>
        )}

        <div className="admin-tabs">
          <button type="button" className={`admin-tab ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>
            <LayoutDashboard size={15} />
            <span>Overview</span>
          </button>
          <button type="button" className={`admin-tab ${tab === "orders" ? "active" : ""}`} onClick={() => setTab("orders")}>
            <ShoppingBag size={15} />
            <span>Orders &amp; Calls ({orders.length})</span>
          </button>
          <button type="button" className={`admin-tab ${tab === "messages" ? "active" : ""}`} onClick={() => setTab("messages")}>
            <Mail size={15} />
            <span>Messages ({messages.length})</span>
          </button>
          <button type="button" className={`admin-tab ${tab === "sketches" ? "active" : ""}`} onClick={() => setTab("sketches")}>
            <Palette size={15} />
            <span>Sketches ({sketches.length})</span>
          </button>
          <button type="button" className={`admin-tab ${tab === "applications" ? "active" : ""}`} onClick={() => setTab("applications")}>
            <Layers size={15} />
            <span>Applications ({applications.length})</span>
          </button>
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div>
            <div className="kpi-grid">
              <div className="card kpi-card">
                <div className="kpi-label">Total Orders</div>
                <div className="kpi-value">{stats?.orders.total ?? orders.length}</div>
              </div>
              <div className="card kpi-card">
                <div className="kpi-label">Calls Scheduled</div>
                <div className="kpi-value">{stats?.orders.call_scheduled_count ?? 0}</div>
              </div>
              <div className="card kpi-card">
                <div className="kpi-label">Unread Messages</div>
                <div className="kpi-value">{stats?.messages.unread_count ?? 0}</div>
              </div>
              <div className="card kpi-card">
                <div className="kpi-label">Sketches Live</div>
                <div className="kpi-value">{stats?.sketches.total ?? sketches.length}</div>
              </div>
              <div className="card kpi-card">
                <div className="kpi-label">Applications Live</div>
                <div className="kpi-value">{stats?.applications.total ?? applications.length}</div>
              </div>
            </div>

            <div className="card" style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
                <h2 style={{ fontFamily: "var(--font-display)", margin: 0, fontSize: "1.2rem" }}>Recent Customer Orders &amp; Call Bookings</h2>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadOrdersCsv(orders)} disabled={orders.length === 0}>
                    <Download size={14} />
                    <span>Export CSV</span>
                  </button>
                  <button type="button" className="btn btn-gold btn-sm" onClick={() => setTab("orders")}>
                    View All
                  </button>
                </div>
              </div>

              {orders.length === 0 ? (
                <p style={{ color: "var(--text-muted)", margin: 0 }}>
                  No orders yet. Whenever a visitor picks a Sketch/Website plan or books a call via Gini AI, it will
                  appear here immediately.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Ref</th>
                        <th>Customer</th>
                        <th>Plan</th>
                        <th>Call Slot</th>
                        <th>Source</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 6).map((o) => (
                        <tr key={o.id}>
                          <td style={{ fontFamily: "var(--font-mono)", color: "var(--gold)" }}>{o.order_ref}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{o.customer_phone || o.customer_email}</div>
                          </td>
                          <td>{o.plan_tier}</td>
                          <td>{o.preferred_call_slot || "—"}</td>
                          <td><span className="status-pill">{o.source.replace("_", " ")}</span></td>
                          <td><span className="status-pill">{o.status.replace("_", " ")}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === "orders" && (
          <div>
            <div className="card" style={{ padding: "1.15rem", marginBottom: "1rem", display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <input
                className="input"
                style={{ flex: "1 1 220px" }}
                placeholder="Search customer, ref, phone, email, plan..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
              <select className="select" style={{ width: "auto" }} value={orderPlanFilter} onChange={(e) => setOrderPlanFilter(e.target.value)}>
                <option value="all">All Plans</option>
                <option value="sketch">Sketch</option>
                <option value="website">Website</option>
                <option value="custom">Custom</option>
              </select>
              <select className="select" style={{ width: "auto" }} value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value="new">New</option>
                <option value="call_scheduled">Call Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
              <button type="button" className="btn btn-gold btn-sm" onClick={() => downloadOrdersCsv(filteredOrders)} disabled={filteredOrders.length === 0}>
                <Download size={14} />
                <span>CSV</span>
              </button>
            </div>

            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer &amp; Contact</th>
                    <th>Chosen Plan</th>
                    <th>Details &amp; Call Slot</th>
                    <th>Status &amp; Notes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)", padding: "2rem" }}>
                        No matching orders found.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <div style={{ fontFamily: "var(--font-mono)", color: "var(--gold)", fontWeight: 600 }}>{o.order_ref}</div>
                          <div style={{ fontSize: "0.74rem", color: "var(--text-soft)" }}>
                            {new Date(o.created_at).toLocaleDateString()}
                          </div>
                          <span className="status-pill" style={{ marginTop: 6 }}>{o.source === "gini_assistant" ? "Gini AI" : "Web Form"}</span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                          {o.customer_phone && <div style={{ fontSize: "0.8rem" }}>{o.customer_phone}</div>}
                          {o.customer_email && <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{o.customer_email}</div>}
                          <div style={{ display: "flex", gap: "0.35rem", marginTop: 6 }}>
                            {o.customer_phone && (
                              <a href={`tel:${o.customer_phone}`} className="btn btn-ghost btn-sm" style={{ padding: "0.25rem 0.55rem", fontSize: "0.72rem" }}>
                                <Phone size={12} /> Call
                              </a>
                            )}
                            {o.customer_email && (
                              <a href={`mailto:${o.customer_email}`} className="btn btn-ghost btn-sm" style={{ padding: "0.25rem 0.55rem", fontSize: "0.72rem" }}>
                                <Mail size={12} /> Email
                              </a>
                            )}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{o.plan_tier}</div>
                          <div style={{ fontSize: "0.78rem", color: "var(--gold)", fontFamily: "var(--font-mono)" }}>
                            {o.plan_type.toUpperCase()} {o.price_label ? `· ${o.price_label}` : ""}
                          </div>
                        </td>
                        <td style={{ maxWidth: 260 }}>
                          {o.preferred_call_slot && (
                            <div style={{ fontSize: "0.8rem", color: "#93c5fd", marginBottom: 4 }}>
                              Call: {o.preferred_call_slot}
                            </div>
                          )}
                          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{o.project_details || "—"}</div>
                        </td>
                        <td style={{ minWidth: 190 }}>
                          <select
                            className="select"
                            style={{ padding: "0.42rem 0.6rem", fontSize: "0.8rem", marginBottom: 6 }}
                            value={o.status}
                            onChange={(e) => void handleOrderStatusChange(o.id, e.target.value as OrderStatus)}
                          >
                            <option value="new">New</option>
                            <option value="call_scheduled">Call Scheduled</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="archived">Archived</option>
                          </select>
                          <input
                            className="input"
                            style={{ padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}
                            defaultValue={o.admin_notes || ""}
                            placeholder="Add private note + blur"
                            onBlur={(e) => {
                              if (e.target.value !== (o.admin_notes || "")) {
                                void handleOrderNotesSave(o.id, e.target.value);
                              }
                            }}
                          />
                        </td>
                        <td>
                          <button type="button" className="icon-btn" onClick={() => void handleOrderDelete(o.id)} aria-label="Delete order">
                            <Trash2 size={15} color="#fca5a5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MESSAGES */}
        {tab === "messages" && (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sender</th>
                  <th>Subject &amp; Message</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {messages.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)", padding: "2rem" }}>
                      No contact messages yet.
                    </td>
                  </tr>
                ) : (
                  messages.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{m.name}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{m.email}</div>
                        {m.phone && <div style={{ fontSize: "0.8rem" }}>{m.phone}</div>}
                      </td>
                      <td style={{ maxWidth: 420 }}>
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>{m.subject}</div>
                        <div style={{ color: "var(--text-muted)", fontSize: "0.84rem" }}>{m.message}</div>
                      </td>
                      <td style={{ fontSize: "0.78rem", color: "var(--text-soft)" }}>
                        {new Date(m.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ padding: "0.42rem 0.6rem", fontSize: "0.8rem" }}
                          value={m.status}
                          onChange={(e) => void handleMessageStatus(m.id, e.target.value as MessageStatus)}
                        >
                          <option value="unread">Unread</option>
                          <option value="replied">Replied</option>
                          <option value="archived">Archived</option>
                        </select>
                      </td>
                      <td>
                        <button type="button" className="icon-btn" onClick={() => void handleMessageDelete(m.id)} aria-label="Delete message">
                          <Trash2 size={15} color="#fca5a5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* SKETCHES MANAGER */}
        {tab === "sketches" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <form className="card" style={{ padding: "1.6rem" }} onSubmit={handleSaveSketch}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ fontFamily: "var(--font-display)", margin: 0, fontSize: "1.2rem" }}>
                  {editingSketchId ? "Edit Sketch" : "Add New Sketch (Image Link or Upload)"}
                </h2>
                {editingSketchId && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetSketchForm}>
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="form-grid">
                <div className="field">
                  <label>Sketch Title *</label>
                  <input className="input" required value={skTitle} onChange={(e) => setSkTitle(e.target.value)} placeholder="e.g., Lord Shiva Charcoal Portrait" />
                </div>
                <div className="field">
                  <label>Category *</label>
                  <select className="select" value={skCategory} onChange={(e) => setSkCategory(e.target.value)}>
                    <option value="Portraits">Portraits</option>
                    <option value="Devotional">Devotional</option>
                    <option value="Anime">Anime</option>
                    <option value="Landscape">Landscape</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
                <div className="field">
                  <label>Medium / Paper</label>
                  <input className="input" value={skMedium} onChange={(e) => setSkMedium(e.target.value)} placeholder="Graphite on A4 Paper" />
                </div>
                <div className="field">
                  <label>Price Label</label>
                  <input className="input" value={skPrice} onChange={(e) => setSkPrice(e.target.value)} placeholder="From ₹2,000" />
                </div>

                <div className="field full">
                  <label>Image Link (URL) — paste a link OR upload a file below *</label>
                  <div style={{ display: "flex", gap: "0.6rem" }}>
                    <input
                      className="input"
                      required
                      value={skImageUrl}
                      onChange={(e) => setSkImageUrl(e.target.value)}
                      placeholder="https://... or /api/media/..."
                    />
                  </div>
                </div>

                <div className="field full">
                  <div
                    className={`upload-zone ${skDragOver ? "dragover" : ""}`}
                    onDragOver={(e) => { e.preventDefault(); setSkDragOver(true); }}
                    onDragLeave={() => setSkDragOver(false)}
                    onDrop={(e) => handleDrop(e, (f) => void uploadSketchFile(f), setSkDragOver)}
                    onClick={() => skFileRef.current?.click()}
                  >
                    <input
                      ref={skFileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      style={{ display: "none" }}
                      onChange={(e) => handleFileInput(e, (f) => void uploadSketchFile(f))}
                    />
                    {skUploading ? (
                      <div style={{ color: "var(--gold)" }}>Uploading &amp; optimizing sketch image...</div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.35rem" }}>
                        <Upload size={22} color="#e5be73" />
                        <strong style={{ fontSize: "0.9rem" }}>Click or drag sketch image to upload</strong>
                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>JPG, PNG, WebP, GIF · Stored in Netlify Blobs</span>
                      </div>
                    )}
                  </div>
                </div>

                {skImageUrl && (
                  <div className="field full">
                    <label>Live Image Preview</label>
                    <div style={{ width: 220, aspectRatio: "4 / 4.5", borderRadius: 12, overflow: "hidden", border: "1px solid var(--border-strong)" }}>
                      <img src={skImageUrl} alt="Sketch preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  </div>
                )}

                <div className="field full">
                  <label>Description</label>
                  <textarea className="textarea" style={{ minHeight: 80 }} value={skDesc} onChange={(e) => setSkDesc(e.target.value)} placeholder="Short note about shading, paper size, or inspiration..." />
                </div>

                <div className="field">
                  <label>Display Order (smaller shows first)</label>
                  <input type="number" className="input" value={skSort} onChange={(e) => setSkSort(e.target.value)} />
                </div>
                <div className="field" style={{ justifyContent: "center" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", marginTop: "1rem" }}>
                    <input type="checkbox" checked={skFeatured} onChange={(e) => setSkFeatured(e.target.checked)} />
                    <span>Mark as Featured Sketch</span>
                  </label>
                </div>
              </div>

              <button type="submit" className="btn btn-gold" disabled={skSaving || skUploading} style={{ marginTop: "1.1rem" }}>
                <ImagePlus size={16} />
                <span>{skSaving ? "Saving..." : editingSketchId ? "Save Changes" : "Publish Sketch"}</span>
              </button>
            </form>

            <div className="admin-item-grid">
              {sketches.map((s) => (
                <div key={s.id} className="card" style={{ overflow: "hidden" }}>
                  <div style={{ aspectRatio: "4 / 4", overflow: "hidden", background: "#0b0b0f" }}>
                    <img src={s.image_url} alt={s.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div style={{ padding: "1rem" }}>
                    <div style={{ fontWeight: 700, fontFamily: "var(--font-display)" }}>{s.title}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
                      {s.category} · Order #{s.sort_order}
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => startEditSketch(s)}>
                        <Pencil size={13} /> Edit
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleDeleteSketch(s.id)}>
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* APPLICATIONS MANAGER */}
        {tab === "applications" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <form className="card" style={{ padding: "1.6rem" }} onSubmit={handleSaveApp}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ fontFamily: "var(--font-display)", margin: 0, fontSize: "1.2rem" }}>
                  {editingAppId ? "Edit Application" : "Add Application Link & Screenshot"}
                </h2>
                {editingAppId && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetAppForm}>
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="form-grid">
                <div className="field full">
                  <label>Live Application Link (URL)</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                    <input
                      className="input"
                      style={{ flex: "1 1 280px" }}
                      value={appUrl}
                      onChange={(e) => setAppUrl(e.target.value)}
                      placeholder="https://my-app.netlify.app"
                    />
                    <button
                      type="button"
                      className="btn btn-gini btn-sm"
                      onClick={() => void handleAutoFetchPreview()}
                      disabled={appFetchingPreview || !appUrl.trim()}
                    >
                      <Sparkles size={14} />
                      <span>{appFetchingPreview ? "Fetching..." : "Auto-Fetch Preview"}</span>
                    </button>
                  </div>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-soft)" }}>
                    When you insert an application link, click Auto-Fetch Preview to pull its preview image automatically — or upload a custom screenshot right below.
                  </span>
                </div>

                {/* Upload image option directly inside Application Link section */}
                <div className="field full">
                  <label>Upload Application Image / Screenshot</label>
                  <div
                    className={`upload-zone ${appDragOver ? "dragover" : ""}`}
                    onDragOver={(e) => { e.preventDefault(); setAppDragOver(true); }}
                    onDragLeave={() => setAppDragOver(false)}
                    onDrop={(e) => handleDrop(e, (f) => void uploadAppFile(f), setAppDragOver)}
                    onClick={() => appFileRef.current?.click()}
                  >
                    <input
                      ref={appFileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      style={{ display: "none" }}
                      onChange={(e) => handleFileInput(e, (f) => void uploadAppFile(f))}
                    />
                    {appUploading ? (
                      <div style={{ color: "var(--gold)" }}>Uploading &amp; optimizing screenshot...</div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.35rem" }}>
                        <Upload size={22} color="#e5be73" />
                        <strong style={{ fontSize: "0.9rem" }}>Click or drag application screenshot to upload</strong>
                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>JPG, PNG, WebP, GIF · Stored in Netlify Blobs</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="field full">
                  <label>Preview Image URL (auto-filled when you upload or fetch)</label>
                  <input
                    className="input"
                    value={appImageUrl}
                    onChange={(e) => setAppImageUrl(e.target.value)}
                    placeholder="https://... or /api/media/..."
                  />
                </div>

                {appImageUrl && (
                  <div className="field full">
                    <label>Card Image Preview</label>
                    <div style={{ width: "min(100%, 340px)", aspectRatio: "16 / 10", borderRadius: 12, overflow: "hidden", border: "1px solid var(--border-strong)" }}>
                      <img src={appImageUrl} alt="Application preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  </div>
                )}

                <div className="field">
                  <label>Application Title *</label>
                  <input className="input" required value={appTitle} onChange={(e) => setAppTitle(e.target.value)} placeholder="e.g., Task Management System" />
                </div>

                <div className="field">
                  <label>Status</label>
                  <select className="select" value={appStatus} onChange={(e) => setAppStatus(e.target.value as AppStatus)}>
                    <option value="Live">Live</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Prototype">Prototype</option>
                  </select>
                </div>

                <div className="field full">
                  <label>Description *</label>
                  <textarea className="textarea" required style={{ minHeight: 90 }} value={appDesc} onChange={(e) => setAppDesc(e.target.value)} placeholder="What this application does and what you built..." />
                </div>

                <div className="field">
                  <label>Tech Stack (comma separated)</label>
                  <input className="input" value={appTech} onChange={(e) => setAppTech(e.target.value)} placeholder="ASP.NET Core, React, SQL Server" />
                </div>

                <div className="field">
                  <label>GitHub / Repo Link (optional)</label>
                  <input className="input" value={appRepoUrl} onChange={(e) => setAppRepoUrl(e.target.value)} placeholder="https://github.com/..." />
                </div>

                <div className="field">
                  <label>Display Order</label>
                  <input type="number" className="input" value={appSort} onChange={(e) => setAppSort(e.target.value)} />
                </div>

                <div className="field" style={{ justifyContent: "center" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", marginTop: "1rem" }}>
                    <input type="checkbox" checked={appFeatured} onChange={(e) => setAppFeatured(e.target.checked)} />
                    <span>Mark as Featured Application</span>
                  </label>
                </div>
              </div>

              <button type="submit" className="btn btn-gold" disabled={appSaving || appUploading} style={{ marginTop: "1.1rem" }}>
                <Link2 size={16} />
                <span>{appSaving ? "Saving..." : editingAppId ? "Save Changes" : "Publish Application"}</span>
              </button>
            </form>

            <div className="admin-item-grid">
              {applications.map((a) => (
                <div key={a.id} className="card" style={{ overflow: "hidden" }}>
                  <div className="app-preview">
                    {a.image_url ? (
                      <img src={a.image_url} alt={a.title} />
                    ) : (
                      <div className="app-placeholder-art">
                        <Layers size={26} color="#e5be73" />
                        <div style={{ fontSize: "0.78rem", marginTop: 6 }}>No screenshot uploaded</div>
                      </div>
                    )}
                  </div>
                  <div style={{ padding: "1rem" }}>
                    <div style={{ fontWeight: 700, fontFamily: "var(--font-display)" }}>{a.title}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.65rem" }}>
                      {a.status} · {a.app_url ? "Link attached" : "No link yet"}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => startEditApp(a)}>
                        <Pencil size={13} /> Edit
                      </button>
                      {a.app_url && (
                        <a href={a.app_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                          <ExternalLink size={13} /> Open
                        </a>
                      )}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleDeleteApp(a.id)}>
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
