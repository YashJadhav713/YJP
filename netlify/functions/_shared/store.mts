import { getStore } from "@netlify/blobs";
import pg from "pg";
import type { ApplicationRow, MessageRow, OrderRow, SketchRow } from "./db.mts";
import { slugify } from "./http.mts";

const SEED_SKETCHES: Array<Omit<SketchRow, "created_at" | "updated_at">> = [
  { id: 1, slug: "bal-gopal-krishna", title: "Bal Gopal (Makhan Chor)", category: "Devotional", description: "Detailed graphite pencil artwork capturing playful childhood innocence of Lord Krishna with the overturned butter pot.", medium: "Graphite on A4 Paper", price_label: "From ₹2,000", image_url: "/images/balgoppal.webp", featured: true, sort_order: 1 },
  { id: 2, slug: "radha-krishna-divine", title: "Radha Krishna", category: "Devotional", description: "Expressive monochrome composition celebrating devotion, grace, and fine ornament shading.", medium: "Charcoal & Graphite", price_label: "From ₹2,500", image_url: "/images/radhe.webp", featured: true, sort_order: 2 },
  { id: 3, slug: "traditional-lotus-portrait", title: "Lotus Frame Portrait", category: "Portraits", description: "Hand-shaded traditional saree portrait surrounded by intricate hand-drawn lotus and floral motifs.", medium: "Graphite on A4 Spiral", price_label: "From ₹3,000", image_url: "/images/riyu.webp", featured: true, sort_order: 3 },
  { id: 4, slug: "demon-slayer-infinity-castle", title: "Demon Slayer — Infinity Castle", category: "Anime", description: "High-energy tribute illustration featuring Tanjiro and the Hashira line-up with dramatic graphite contrast.", medium: "Graphite & Ink", price_label: "From ₹2,200", image_url: "/images/demon.webp", featured: true, sort_order: 4 },
  { id: 5, slug: "vintage-chair-portrait", title: "Royal Vintage Portrait", category: "Portraits", description: "Classic seated portrait showcasing ornate Victorian chair carving and rich hair texture.", medium: "Graphite on A4 Paper", price_label: "From ₹2,500", image_url: "/images/girl.webp", featured: true, sort_order: 5 },
  { id: 6, slug: "studio-painter-landscape", title: "The Artist at Work", category: "Landscape", description: "Atmospheric studio scene capturing an artist painting a serene mountain valley beside a tray of brushes.", medium: "Charcoal & Graphite", price_label: "From ₹2,800", image_url: "/images/env.webp", featured: true, sort_order: 6 },
  { id: 7, slug: "saree-portrait-study", title: "Grace in Saree", category: "Portraits", description: "Realistic portrait focusing on nuanced expression, draped fabric textures, and natural lighting.", medium: "Graphite on A4 Paper", price_label: "From ₹2,000", image_url: "/images/model.webp", featured: false, sort_order: 7 },
  { id: 8, slug: "serene-portrait-study", title: "Moment of Stillness", category: "Portraits", description: "Expressive eyes-closed pencil study highlighting fine hair strands and soft facial tonal transitions.", medium: "Graphite on A4 Spiral", price_label: "From ₹2,000", image_url: "/images/child.webp", featured: false, sort_order: 8 },
  { id: 9, slug: "hardy-sandhu-portrait", title: "Hardy Sandhu", category: "Portraits", description: "Celebrity pencil portrait featuring layered hair shading, facial contours, and sharp linework.", medium: "Graphite on Paper", price_label: "From ₹2,000", image_url: "/images/hardy-sandhu.webp", featured: false, sort_order: 9 },
  { id: 10, slug: "smiling-portrait-commission", title: "Custom Portrait Study", category: "Portraits", description: "Crisp realistic portrait commissioned with lifelike eyes, blazer shading, and smooth skin tones.", medium: "Graphite on A4 Paper", price_label: "From ₹2,000", image_url: "/images/rd.webp", featured: false, sort_order: 10 },
  { id: 11, slug: "anime-music-girl", title: "Lo-Fi Melody", category: "Anime", description: "Clean anime character illustration with glowing eye highlights and delicate headphone detailing.", medium: "Graphite & Fine Liner", price_label: "From ₹1,800", image_url: "/images/kg.webp", featured: false, sort_order: 11 },
  { id: 12, slug: "anime-contemplation", title: "Quiet Gaze", category: "Anime", description: "Minimalist manga-inspired portrait focusing on flowing hair silhouettes and calm expression.", medium: "Graphite on A4 Spiral", price_label: "From ₹1,800", image_url: "/images/kb.webp", featured: false, sort_order: 12 },
  { id: 13, slug: "anime-hoodie-pose", title: "Street Style Sketch", category: "Anime", description: "Dynamic anime figure drawing highlighting fabric folds, shadow depth, and clean proportions.", medium: "Graphite on A4 Spiral", price_label: "From ₹1,800", image_url: "/images/love.webp", featured: false, sort_order: 13 },
];

const SEED_APPLICATIONS: Array<Omit<ApplicationRow, "created_at" | "updated_at">> = [
  {
    id: 1,
    slug: "task-management-system",
    title: "Task Management System",
    description: "Responsive full-stack task creation, tracking, and update platform built with clean navigation and real-time ASP.NET Core Web API data handling (Oct 2025 – Dec 2025).",
    app_url: null,
    repo_url: null,
    image_url: null,
    tech_stack: ["ASP.NET Core", "Web API", "HTML/CSS", "Bootstrap", "JavaScript", "SQL Server"],
    status: "Prototype",
    featured: true,
    sort_order: 1,
  },
  {
    id: 2,
    slug: "centralized-enquiry-system",
    title: "Centralized Enquiry System",
    description: "Multi-role enquiry submission and tracking application with dedicated dashboards for Admin, HR, and Applicants — reducing manual tracking effort by 30% (Aug 2025 – Sep 2025).",
    app_url: null,
    repo_url: null,
    image_url: null,
    tech_stack: ["ASP.NET Core", "REST API", "SQL Server", "Bootstrap", "Role-Based UI"],
    status: "Prototype",
    featured: true,
    sort_order: 2,
  },
  {
    id: 3,
    slug: "student-record-management-system",
    title: "Student Record Management System",
    description: "Structured MVC + Web API application for complete student record CRUD operations with intuitive layouts and responsive UI (Jan 2026 – Feb 2026).",
    app_url: null,
    repo_url: null,
    image_url: null,
    tech_stack: ["ASP.NET MVC", "Entity Framework Core", "Web API", "SQL Server", "Bootstrap"],
    status: "Prototype",
    featured: true,
    sort_order: 3,
  },
];

function getSqlUrl(): string | null {
  const url = Netlify.env.get("DATABASE_URL") || Netlify.env.get("NETLIFY_DATABASE_URL");
  return url && url.trim().length > 0 ? url.trim() : null;
}

export function getStorageMode(): "postgres" | "blobs" {
  return getSqlUrl() ? "postgres" : "blobs";
}

let sqlPool: pg.Pool | null = null;
let schemaReadyPromise: Promise<void> | null = null;

function getPool(): pg.Pool {
  const url = getSqlUrl();
  if (!url) throw new Error("DATABASE_URL not configured");
  if (!sqlPool) {
    const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
    sqlPool = new pg.Pool({
      connectionString: url,
      max: 5,
      ssl: isLocal ? false : { rejectUnauthorized: true },
    });
  }
  return sqlPool;
}

async function ensureSqlSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
          id BIGSERIAL PRIMARY KEY,
          order_ref TEXT UNIQUE NOT NULL,
          customer_name TEXT NOT NULL,
          customer_email TEXT,
          customer_phone TEXT,
          plan_type TEXT NOT NULL CHECK (plan_type IN ('sketch', 'website', 'custom')),
          plan_tier TEXT NOT NULL,
          price_label TEXT,
          preferred_call_slot TEXT,
          project_details TEXT,
          source TEXT NOT NULL DEFAULT 'order_form' CHECK (source IN ('order_form', 'gini_assistant', 'pricing_cta')),
          status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'call_scheduled', 'in_progress', 'completed', 'archived')),
          admin_notes TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS messages (
          id BIGSERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT,
          subject TEXT NOT NULL,
          message TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'replied', 'archived')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS sketches (
          id BIGSERIAL PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          description TEXT,
          medium TEXT,
          price_label TEXT,
          image_url TEXT NOT NULL,
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          sort_order INTEGER NOT NULL DEFAULT 100,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS applications (
          id BIGSERIAL PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          app_url TEXT,
          repo_url TEXT,
          image_url TEXT,
          tech_stack TEXT[] NOT NULL DEFAULT '{}',
          status TEXT NOT NULL DEFAULT 'Live' CHECK (status IN ('Live', 'In Progress', 'Prototype')),
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          sort_order INTEGER NOT NULL DEFAULT 100,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      for (const s of SEED_SKETCHES) {
        await pool.query(
          `INSERT INTO sketches (slug, title, category, description, medium, price_label, image_url, featured, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           ON CONFLICT (slug) DO NOTHING`,
          [s.slug, s.title, s.category, s.description, s.medium, s.price_label, s.image_url, s.featured, s.sort_order]
        );
      }
      for (const a of SEED_APPLICATIONS) {
        await pool.query(
          `INSERT INTO applications (slug, title, description, app_url, repo_url, image_url, tech_stack, status, featured, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (slug) DO NOTHING`,
          [a.slug, a.title, a.description, a.app_url, a.repo_url, a.image_url, a.tech_stack, a.status, a.featured, a.sort_order]
        );
      }
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

function makeNumericId(): number {
  return Date.now() * 100 + Math.floor(Math.random() * 100);
}

function store(name: string) {
  return getStore({ name, consistency: "strong" });
}

async function listBlobRecords<T>(storeName: string): Promise<T[]> {
  const s = store(storeName);
  const { blobs } = await s.list();
  const entries = await Promise.all(
    blobs.map((b) => s.get(b.key, { type: "json" }).catch(() => null))
  );
  return entries.filter((x): x is T => x !== null && typeof x === "object");
}

async function ensureBlobCatalogSeeded(): Promise<void> {
  const meta = store("portfolio-meta");
  const seeded = await meta.get("catalog_seeded_v1");
  if (seeded) return;

  const skStore = store("portfolio-sketches");
  const appStore = store("portfolio-applications");
  const now = new Date().toISOString();

  await Promise.all([
    ...SEED_SKETCHES.map((s) =>
      skStore.setJSON(String(s.id), { ...s, created_at: now, updated_at: now }, { onlyIfNew: true })
    ),
    ...SEED_APPLICATIONS.map((a) =>
      appStore.setJSON(String(a.id), { ...a, created_at: now, updated_at: now }, { onlyIfNew: true })
    ),
  ]);
  await meta.set("catalog_seeded_v1", now);
}

// ============================================================
// ORDERS
// ============================================================

export interface NewOrderInput {
  order_ref: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  plan_type: "sketch" | "website" | "custom";
  plan_tier: string;
  price_label: string | null;
  preferred_call_slot: string | null;
  project_details: string | null;
  source: "order_form" | "gini_assistant" | "pricing_cta";
  status: "new" | "call_scheduled" | "in_progress" | "completed" | "archived";
}

export async function listOrders(): Promise<OrderRow[]> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<OrderRow>("SELECT * FROM orders ORDER BY created_at DESC LIMIT 500");
    return rows.map((r) => ({ ...r, id: Number(r.id) }));
  }
  const rows = await listBlobRecords<OrderRow>("portfolio-orders");
  return rows.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function createOrder(input: NewOrderInput): Promise<OrderRow> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<OrderRow>(
      `INSERT INTO orders (
        order_ref, customer_name, customer_email, customer_phone,
        plan_type, plan_tier, price_label, preferred_call_slot,
        project_details, source, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        input.order_ref,
        input.customer_name,
        input.customer_email,
        input.customer_phone,
        input.plan_type,
        input.plan_tier,
        input.price_label,
        input.preferred_call_slot,
        input.project_details,
        input.source,
        input.status,
      ]
    );
    return { ...rows[0], id: Number(rows[0].id) };
  }

  const now = new Date().toISOString();
  const order: OrderRow = {
    id: makeNumericId(),
    ...input,
    admin_notes: null,
    created_at: now,
    updated_at: now,
  };
  await store("portfolio-orders").setJSON(String(order.id), order);
  return order;
}

export async function updateOrder(
  id: number,
  updates: { status?: OrderRow["status"]; admin_notes?: string | null; preferred_call_slot?: string | null }
): Promise<OrderRow | null> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows: ex } = await getPool().query<OrderRow>("SELECT * FROM orders WHERE id = $1", [id]);
    if (ex.length === 0) return null;
    const cur = ex[0];
    const { rows } = await getPool().query<OrderRow>(
      `UPDATE orders SET status=$1, admin_notes=$2, preferred_call_slot=$3, updated_at=NOW() WHERE id=$4 RETURNING *`,
      [
        updates.status ?? cur.status,
        updates.admin_notes === undefined ? cur.admin_notes : updates.admin_notes,
        updates.preferred_call_slot === undefined ? cur.preferred_call_slot : updates.preferred_call_slot,
        id,
      ]
    );
    return { ...rows[0], id: Number(rows[0].id) };
  }

  const s = store("portfolio-orders");
  const cur = (await s.get(String(id), { type: "json" })) as OrderRow | null;
  if (!cur) return null;
  const updated: OrderRow = {
    ...cur,
    status: updates.status ?? cur.status,
    admin_notes: updates.admin_notes === undefined ? cur.admin_notes : updates.admin_notes,
    preferred_call_slot: updates.preferred_call_slot === undefined ? cur.preferred_call_slot : updates.preferred_call_slot,
    updated_at: new Date().toISOString(),
  };
  await s.setJSON(String(id), updated);
  return updated;
}

export async function deleteOrder(id: number): Promise<boolean> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rowCount } = await getPool().query("DELETE FROM orders WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  }
  const s = store("portfolio-orders");
  const cur = await s.getMetadata(String(id));
  if (!cur) return false;
  await s.delete(String(id));
  return true;
}

// ============================================================
// MESSAGES
// ============================================================

export async function listMessages(): Promise<MessageRow[]> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<MessageRow>("SELECT * FROM messages ORDER BY created_at DESC LIMIT 500");
    return rows.map((r) => ({ ...r, id: Number(r.id) }));
  }
  const rows = await listBlobRecords<MessageRow>("portfolio-messages");
  return rows.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function createMessage(input: {
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
}): Promise<MessageRow> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<MessageRow>(
      `INSERT INTO messages (name, email, phone, subject, message) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [input.name, input.email, input.phone, input.subject, input.message]
    );
    return { ...rows[0], id: Number(rows[0].id) };
  }
  const msg: MessageRow = {
    id: makeNumericId(),
    ...input,
    status: "unread",
    created_at: new Date().toISOString(),
  };
  await store("portfolio-messages").setJSON(String(msg.id), msg);
  return msg;
}

export async function updateMessageStatus(id: number, status: MessageRow["status"]): Promise<MessageRow | null> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<MessageRow>(
      "UPDATE messages SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );
    return rows[0] ? { ...rows[0], id: Number(rows[0].id) } : null;
  }
  const s = store("portfolio-messages");
  const cur = (await s.get(String(id), { type: "json" })) as MessageRow | null;
  if (!cur) return null;
  const updated: MessageRow = { ...cur, status };
  await s.setJSON(String(id), updated);
  return updated;
}

export async function deleteMessage(id: number): Promise<boolean> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rowCount } = await getPool().query("DELETE FROM messages WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  }
  const s = store("portfolio-messages");
  const cur = await s.getMetadata(String(id));
  if (!cur) return false;
  await s.delete(String(id));
  return true;
}

// ============================================================
// SKETCHES
// ============================================================

export async function listSketches(): Promise<SketchRow[]> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<SketchRow>(
      "SELECT * FROM sketches ORDER BY sort_order ASC, created_at DESC"
    );
    return rows.map((r) => ({ ...r, id: Number(r.id) }));
  }
  await ensureBlobCatalogSeeded();
  const rows = await listBlobRecords<SketchRow>("portfolio-sketches");
  return rows.sort((a, b) => a.sort_order - b.sort_order || new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function createSketch(input: Omit<SketchRow, "id" | "slug" | "created_at" | "updated_at">): Promise<SketchRow> {
  const slug = slugify(input.title);
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<SketchRow>(
      `INSERT INTO sketches (slug, title, category, description, medium, price_label, image_url, featured, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [slug, input.title, input.category, input.description, input.medium, input.price_label, input.image_url, input.featured, input.sort_order]
    );
    return { ...rows[0], id: Number(rows[0].id) };
  }
  await ensureBlobCatalogSeeded();
  const now = new Date().toISOString();
  const row: SketchRow = { id: makeNumericId(), slug, ...input, created_at: now, updated_at: now };
  await store("portfolio-sketches").setJSON(String(row.id), row);
  return row;
}

export async function updateSketch(
  id: number,
  updates: Partial<Omit<SketchRow, "id" | "slug" | "created_at" | "updated_at">>
): Promise<SketchRow | null> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows: ex } = await getPool().query<SketchRow>("SELECT * FROM sketches WHERE id = $1", [id]);
    if (ex.length === 0) return null;
    const c = ex[0];
    const { rows } = await getPool().query<SketchRow>(
      `UPDATE sketches
       SET title=$1, category=$2, description=$3, medium=$4, price_label=$5, image_url=$6, featured=$7, sort_order=$8, updated_at=NOW()
       WHERE id=$9 RETURNING *`,
      [
        updates.title ?? c.title,
        updates.category ?? c.category,
        updates.description === undefined ? c.description : updates.description,
        updates.medium === undefined ? c.medium : updates.medium,
        updates.price_label === undefined ? c.price_label : updates.price_label,
        updates.image_url ?? c.image_url,
        updates.featured ?? c.featured,
        updates.sort_order ?? c.sort_order,
        id,
      ]
    );
    return { ...rows[0], id: Number(rows[0].id) };
  }
  await ensureBlobCatalogSeeded();
  const s = store("portfolio-sketches");
  const cur = (await s.get(String(id), { type: "json" })) as SketchRow | null;
  if (!cur) return null;
  const updated: SketchRow = { ...cur, ...updates, updated_at: new Date().toISOString() };
  await s.setJSON(String(id), updated);
  return updated;
}

export async function deleteSketch(id: number): Promise<boolean> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rowCount } = await getPool().query("DELETE FROM sketches WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  }
  await ensureBlobCatalogSeeded();
  const s = store("portfolio-sketches");
  const cur = await s.getMetadata(String(id));
  if (!cur) return false;
  await s.delete(String(id));
  return true;
}

// ============================================================
// APPLICATIONS
// ============================================================

export async function listApplications(): Promise<ApplicationRow[]> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<ApplicationRow>(
      "SELECT * FROM applications ORDER BY sort_order ASC, created_at DESC"
    );
    return rows.map((r) => ({ ...r, id: Number(r.id) }));
  }
  await ensureBlobCatalogSeeded();
  const rows = await listBlobRecords<ApplicationRow>("portfolio-applications");
  return rows.sort((a, b) => a.sort_order - b.sort_order || new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function createApplication(
  input: Omit<ApplicationRow, "id" | "slug" | "created_at" | "updated_at">
): Promise<ApplicationRow> {
  const slug = slugify(input.title);
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows } = await getPool().query<ApplicationRow>(
      `INSERT INTO applications (slug, title, description, app_url, repo_url, image_url, tech_stack, status, featured, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [slug, input.title, input.description, input.app_url, input.repo_url, input.image_url, input.tech_stack, input.status, input.featured, input.sort_order]
    );
    return { ...rows[0], id: Number(rows[0].id) };
  }
  await ensureBlobCatalogSeeded();
  const now = new Date().toISOString();
  const row: ApplicationRow = { id: makeNumericId(), slug, ...input, created_at: now, updated_at: now };
  await store("portfolio-applications").setJSON(String(row.id), row);
  return row;
}

export async function updateApplication(
  id: number,
  updates: Partial<Omit<ApplicationRow, "id" | "slug" | "created_at" | "updated_at">>
): Promise<ApplicationRow | null> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rows: ex } = await getPool().query<ApplicationRow>("SELECT * FROM applications WHERE id = $1", [id]);
    if (ex.length === 0) return null;
    const c = ex[0];
    const { rows } = await getPool().query<ApplicationRow>(
      `UPDATE applications
       SET title=$1, description=$2, app_url=$3, repo_url=$4, image_url=$5, tech_stack=$6, status=$7, featured=$8, sort_order=$9, updated_at=NOW()
       WHERE id=$10 RETURNING *`,
      [
        updates.title ?? c.title,
        updates.description ?? c.description,
        updates.app_url === undefined ? c.app_url : updates.app_url,
        updates.repo_url === undefined ? c.repo_url : updates.repo_url,
        updates.image_url === undefined ? c.image_url : updates.image_url,
        updates.tech_stack ?? c.tech_stack,
        updates.status ?? c.status,
        updates.featured ?? c.featured,
        updates.sort_order ?? c.sort_order,
        id,
      ]
    );
    return { ...rows[0], id: Number(rows[0].id) };
  }
  await ensureBlobCatalogSeeded();
  const s = store("portfolio-applications");
  const cur = (await s.get(String(id), { type: "json" })) as ApplicationRow | null;
  if (!cur) return null;
  const updated: ApplicationRow = { ...cur, ...updates, updated_at: new Date().toISOString() };
  await s.setJSON(String(id), updated);
  return updated;
}

export async function deleteApplication(id: number): Promise<boolean> {
  if (getStorageMode() === "postgres") {
    await ensureSqlSchema();
    const { rowCount } = await getPool().query("DELETE FROM applications WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  }
  await ensureBlobCatalogSeeded();
  const s = store("portfolio-applications");
  const cur = await s.getMetadata(String(id));
  if (!cur) return false;
  await s.delete(String(id));
  return true;
}
