import type { Config } from "@netlify/functions";
import { getDb, type OrderRow } from "./_shared/db.mts";
import {
  cleanOptionalText,
  cleanText,
  errorJson,
  generateOrderRef,
  isValidEmail,
  json,
  parseJsonBody,
} from "./_shared/http.mts";

const VALID_PLAN_TYPES = new Set(["sketch", "website", "custom"]);
const VALID_SOURCES = new Set(["order_form", "gini_assistant", "pricing_cta"]);

export default async (req: Request) => {
  if (req.method !== "POST") {
    return errorJson("Method not allowed", 405);
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return errorJson("Invalid JSON request body", 400);
  }

  const customerName = cleanText(body.customer_name, 120);
  const customerEmail = cleanOptionalText(body.customer_email, 160);
  const customerPhone = cleanOptionalText(body.customer_phone, 40);
  const planTypeRaw = cleanText(body.plan_type, 20).toLowerCase();
  const planType = VALID_PLAN_TYPES.has(planTypeRaw) ? planTypeRaw : "custom";
  const planTier = cleanText(body.plan_tier, 120) || (planType === "sketch" ? "A4 Realistic Sketch" : planType === "website" ? "Portfolio / Business Site" : "Custom Inquiry");
  const priceLabel = cleanOptionalText(body.price_label, 60);
  const preferredCallSlot = cleanOptionalText(body.preferred_call_slot, 120);
  const projectDetails = cleanOptionalText(body.project_details, 2000);
  const sourceRaw = cleanText(body.source, 30);
  const source = VALID_SOURCES.has(sourceRaw) ? sourceRaw : "order_form";

  if (customerName.length < 2) {
    return errorJson("Please enter your full name.", 400);
  }
  if (!customerEmail && !customerPhone) {
    return errorJson("Please provide a phone number or email so Yash can reach you.", 400);
  }
  if (customerEmail && !isValidEmail(customerEmail)) {
    return errorJson("Please enter a valid email address.", 400);
  }

  const orderRef = generateOrderRef();
  const status = preferredCallSlot ? "call_scheduled" : "new";

  try {
    const db = getDb();
    const [order] = await db.sql<OrderRow>`
      INSERT INTO orders (
        order_ref,
        customer_name,
        customer_email,
        customer_phone,
        plan_type,
        plan_tier,
        price_label,
        preferred_call_slot,
        project_details,
        source,
        status
      )
      VALUES (
        ${orderRef},
        ${customerName},
        ${customerEmail},
        ${customerPhone},
        ${planType},
        ${planTier},
        ${priceLabel},
        ${preferredCallSlot},
        ${projectDetails},
        ${source},
        ${status}
      )
      RETURNING *
    `;

    return json({ ok: true, order }, 201);
  } catch (err) {
    console.error("POST /api/orders failed:", err);
    return errorJson("Could not save your order right now. Please try again.", 500);
  }
};

export const config: Config = {
  path: "/api/orders",
  method: "POST",
};
