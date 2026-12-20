export type PlanType = "sketch" | "website" | "custom";
export type OrderStatus = "new" | "call_scheduled" | "in_progress" | "completed" | "archived";
export type MessageStatus = "unread" | "replied" | "archived";
export type AppStatus = "Live" | "In Progress" | "Prototype";

export interface SketchItem {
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
  created_at?: string;
  updated_at?: string;
}

export interface ApplicationItem {
  id: number;
  slug: string;
  title: string;
  description: string;
  app_url: string | null;
  repo_url: string | null;
  image_url: string | null;
  tech_stack: string[];
  status: AppStatus;
  featured: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface PatentItem {
  id: string;
  title: string;
  classCode: string;
  filedDate: string;
  issuedDate: string;
  serialNo: string;
  imageUrl: string;
  summary: string;
}

export interface PlanItem {
  id: string;
  planType: PlanType;
  tier: string;
  price: string;
  subtitle: string;
  popular: boolean;
  features: string[];
}

export interface OrderRecord {
  id: number;
  order_ref: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  plan_type: PlanType;
  plan_tier: string;
  price_label: string | null;
  preferred_call_slot: string | null;
  project_details: string | null;
  source: "order_form" | "gini_assistant" | "pricing_cta";
  status: OrderStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageRecord {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: MessageStatus;
  created_at: string;
}

export interface ProfileData {
  fullName: string;
  brandName: string;
  headline: string;
  location: string;
  phone: string;
  phoneRaw: string;
  email: string;
  website: string;
  socials: {
    linkedin: string;
    linkedinAlt: string;
    instagram: string;
    pinterest: string;
    facebook: string;
    github: string;
    maps: string;
  };
  experience: Array<{
    role: string;
    org: string;
    period: string;
    highlights: string[];
  }>;
  education: Array<{
    degree: string;
    institution: string;
    year: string;
  }>;
  certifications: string[];
  patents: PatentItem[];
  plans: PlanItem[];
}

export interface PortfolioPayload {
  sketches: SketchItem[];
  applications: ApplicationItem[];
  patents: PatentItem[];
  plans: PlanItem[];
  profile: ProfileData;
}

export interface AdminStats {
  admin: { email?: string; name?: string; roles: string[] };
  storageMode?: "postgres" | "blobs";
  orders: {
    total: number;
    new_count: number;
    call_scheduled_count: number;
    sketch_count: number;
    website_count: number;
  };
  messages: {
    total: number;
    unread_count: number;
  };
  sketches: { total: number };
  applications: { total: number };
}

export interface GiniMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  actionBadge?: string;
}

export type GiniAction =
  | { type: "open_admin" }
  | { type: "navigate"; section: string }
  | { type: "order_created"; orderRef: string; planTier: string; preferredCallSlot?: string | null };
