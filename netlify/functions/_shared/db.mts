import { getDatabase } from "@netlify/database";

let cachedDb: ReturnType<typeof getDatabase> | null = null;

export function getDb() {
  if (!cachedDb) {
    cachedDb = getDatabase();
  }
  return cachedDb;
}

export interface OrderRow {
  id: number;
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
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: "unread" | "replied" | "archived";
  created_at: string;
}

export interface SketchRow {
  id: number;
  slug: string;
  title: string;
  category: string;
  description: string | null;
  medium: string | null;
  price_label: string | null;
  image_url: string;
  featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRow {
  id: number;
  slug: string;
  title: string;
  description: string;
  app_url: string | null;
  repo_url: string | null;
  image_url: string | null;
  tech_stack: string[];
  status: "Live" | "In Progress" | "Prototype";
  featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}
