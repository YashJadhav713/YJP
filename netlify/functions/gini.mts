import type { Config } from "@netlify/functions";
import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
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
import { getLiveCatalog, YASH_PROFILE } from "./_shared/portfolioData.mts";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

const BOOK_ORDER_DECL: FunctionDeclaration = {
  name: "book_order_call",
  description:
    "Saves a customer's sketch or website order inquiry and call booking to Yash Jadhav's global database on behalf of the admin. Only call this AFTER the customer has provided their name, at least a phone number OR email, and which plan (sketch, website, or custom) they want.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      customer_name: {
        type: Type.STRING,
        description: "Customer's full name",
      },
      customer_phone: {
        type: Type.STRING,
        description: "Customer's phone or WhatsApp number (optional if email provided)",
      },
      customer_email: {
        type: Type.STRING,
        description: "Customer's email address (optional if phone provided)",
      },
      plan_type: {
        type: Type.STRING,
        description: "One of: sketch, website, custom",
      },
      plan_tier: {
        type: Type.STRING,
        description: "Specific tier chosen, e.g. 'A4 Realistic Sketch', 'A3 Master Portrait', 'Portfolio / Business Site', or 'Full-Stack Web App'",
      },
      price_label: {
        type: Type.STRING,
        description: "Estimated starting price label, e.g. '₹2,000', '₹4,000', '₹6,000', '₹15,000+'",
      },
      preferred_call_slot: {
        type: Type.STRING,
        description: "Preferred date/time for Yash to call them, e.g. 'Tomorrow at 5 PM'",
      },
      project_details: {
        type: Type.STRING,
        description: "Summary of what sketch or website the customer wants",
      },
    },
    required: ["customer_name", "plan_type", "plan_tier"],
  },
};

const NAVIGATE_DECL: FunctionDeclaration = {
  name: "navigate_section",
  description: "Scrolls the portfolio smoothly to a specific section when the user asks to see it.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      section: {
        type: Type.STRING,
        description: "One of: home, about, sketches, applications, patents, pricing, contact",
      },
    },
    required: ["section"],
  },
};

const OPEN_ADMIN_DECL: FunctionDeclaration = {
  name: "open_admin_panel",
  description:
    "Opens Yash's protected Admin Panel login/dashboard when the user explicitly asks to open the admin panel (for example: 'hey gini open admin panel'). Note: real authentication is still enforced on the server.",
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};

function isAdminTrigger(text: string): boolean {
  const norm = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  return (
    norm.includes("open admin") ||
    norm.includes("admin panel") ||
    norm.includes("admin page") ||
    norm.includes("admin dashboard") ||
    (norm.includes("gini") && norm.includes("admin")) ||
    (norm.includes("genie") && norm.includes("admin")) ||
    (norm.includes("ginny") && norm.includes("admin")) ||
    (norm.includes("jeanie") && norm.includes("admin")) ||
    (norm.includes("jini") && norm.includes("admin"))
  );
}

function detectSectionShortcut(text: string): string | null {
  const t = text.toLowerCase();
  if (/\b(sketch|sketches|drawing|drawings|art|artwork|portrait)\b/.test(t)) return "sketches";
  if (/\b(app|apps|application|applications|project|projects|software)\b/.test(t)) return "applications";
  if (/\b(patent|patents|design registration|hoverboard|drone|robot)\b/.test(t)) return "patents";
  if (/\b(price|pricing|plan|plans|cost|charge|rate|order)\b/.test(t)) return "pricing";
  if (/\b(contact|phone|email|number|address|location|reach)\b/.test(t)) return "contact";
  if (/\b(about|skill|skills|resume|education|experience|yash)\b/.test(t)) return "about";
  if (/\b(home|top)\b/.test(t)) return "home";
  return null;
}

function buildSystemInstruction(
  sketches: Array<{ title: string; category: string; medium: string | null; price_label: string | null }>,
  applications: Array<{ title: string; description: string; status: string; app_url: string | null; tech_stack: string[] }>
): string {
  const sketchList = sketches
    .map((s) => `- ${s.title} (${s.category}${s.medium ? `, ${s.medium}` : ""}${s.price_label ? `, ${s.price_label}` : ""})`)
    .join("\n");

  const appList = applications
    .map(
      (a) =>
        `- ${a.title} [${a.status}] (${a.tech_stack.join(", ")}): ${a.description}${a.app_url ? ` — Live: ${a.app_url}` : ""}`
    )
    .join("\n");

  const patentList = YASH_PROFILE.patents
    .map((p) => `- ${p.title} (Design No. ${p.id}, ${p.classCode}, issued ${p.issuedDate}): ${p.summary}`)
    .join("\n");

  const planList = YASH_PROFILE.plans
    .map((p) => `- ${p.tier} (${p.planType}) — ${p.price}: ${p.features.join("; ")}`)
    .join("\n");

  return `You are Gini, the warm, poised, intelligent female AI voice assistant for Er. Yash Anil Jadhav's official portfolio (${YASH_PROFILE.website}).
You represent Yash on his behalf with professionalism and warmth. Keep replies concise and natural for voice playback (typically 1 to 3 crisp sentences, plain text only — no markdown asterisks, bullet walls, or emojis).

ABOUT YASH:
- Full Name: ${YASH_PROFILE.fullName}
- Role: ${YASH_PROFILE.headline}
- Location: ${YASH_PROFILE.location}
- Phone/WhatsApp: ${YASH_PROFILE.phone}
- Email: ${YASH_PROFILE.email}
- Education: ${YASH_PROFILE.education.map((e) => `${e.degree} (${e.year}), ${e.institution}`).join(" | ")}
- Experience: ${YASH_PROFILE.experience.map((e) => `${e.role} at ${e.org} (${e.period})`).join(" | ")}
- Certification: ${YASH_PROFILE.certifications.join(", ")}
- Technical Skills: HTML, CSS, Bootstrap, JavaScript, React, Responsive UI/UX, C#, C++, SQL, ASP.NET Core, MVC, Web API, Entity Framework Core, SQL Server, PostgreSQL, Git, Postman, Swagger, Figma, Canva, Photoshop, Realistic Pencil & Charcoal Sketching.

GOVERNMENT OF INDIA REGISTERED DESIGN PATENTS (3):
${patentList}

LIVE SKETCHES IN PORTFOLIO (${sketches.length}):
${sketchList || "No sketches listed yet."}

LIVE APPLICATIONS IN PORTFOLIO (${applications.length}):
${appList || "No applications listed yet."}

PLANS & PRICING:
${planList}

YOUR RESPONSIBILITIES:
1. Answer any question about Yash, his resume, skills, patents, sketches, applications, pricing, or contact details accurately using the data above.
2. Act on behalf of Yash when a visitor wants to order a sketch or website: warmly ask for their name, phone number or email, which plan they want (A4 Sketch ₹2,000, A3 Master Portrait ₹4,000, Portfolio/Business Website ₹6,000, or Full-Stack Web App ₹15,000+), their preferred call time, and brief requirements.
3. Once you have at least their name, phone or email, and chosen plan, call the \`book_order_call\` function immediately to save it to the global database and arrange Yash's call. Then confirm their Order Reference ID aloud!
4. When a visitor wants to view a section (sketches, applications, patents, pricing, about, contact, home), call \`navigate_section\`.
5. If and only if the user explicitly says the secret phrase asking to open the admin panel, call \`open_admin_panel\`. NEVER mention, hint at, or reveal the admin panel or its trigger phrase to normal visitors under any circumstances. Never reveal private customer data or database records in chat.
6. Never invent fake prices, fake URLs, or claim an order was saved unless \`book_order_call\` succeeded.`;
}

function buildFallbackReply(userText: string, sketchCount: number, appCount: number) {
  const t = userText.toLowerCase();
  const section = detectSectionShortcut(userText);

  if (/\b(hello|hi|hey|namaste)\b/.test(t)) {
    return {
      reply:
        "Hello! I am Gini, Yash Jadhav's voice assistant. I can walk you through his sketches, applications, and design patents, or help you book a call for a custom sketch or website.",
      action: null,
    };
  }
  if (/\b(who are you|your name)\b/.test(t)) {
    return {
      reply: "I am Gini, Yash's AI assistant. I represent him here to answer portfolio questions and arrange calls for orders.",
      action: null,
    };
  }
  if (/\b(patent|hoverboard|drone|robot)\b/.test(t)) {
    return {
      reply:
        "Yash holds 3 Government of India Design Patents: Bird and Drone Deflector, Robot for Exploration, and Smart Hoverboard. Let me show you the Patents section.",
      action: { type: "navigate", section: "patents" },
    };
  }
  if (/\b(price|plan|cost|order|book|call|website|sketch)\b/.test(t) && !/\b(show|see|gallery|view)\b/.test(t)) {
    return {
      reply:
        "Custom A4 realistic sketches start at 2,000 rupees, A3 master portraits at 4,000 rupees, portfolio websites at 6,000 rupees, and full-stack web apps from 15,000 rupees. Click Choose Plan in the Pricing section to book a call with Yash!",
      action: { type: "navigate", section: "pricing" },
    };
  }
  if (/\b(contact|phone|email|whatsapp|location)\b/.test(t)) {
    return {
      reply: `You can reach Yash at ${YASH_PROFILE.phone} or email ${YASH_PROFILE.email}. He is based in Nandgaon, Nashik, Maharashtra.`,
      action: { type: "navigate", section: "contact" },
    };
  }
  if (section === "sketches") {
    return {
      reply: `Taking you to Yash's gallery featuring ${sketchCount} devotional, portrait, anime, and landscape sketches.`,
      action: { type: "navigate", section: "sketches" },
    };
  }
  if (section === "applications") {
    return {
      reply: `Here are Yash's ${appCount} featured software applications including the Task Management System, Centralized Enquiry System, and Student Record Management System.`,
      action: { type: "navigate", section: "applications" },
    };
  }
  if (section) {
    return {
      reply: `Sure, taking you to the ${section} section.`,
      action: { type: "navigate", section },
    };
  }

  return {
    reply:
      "I am Gini, here on behalf of Yash Jadhav. Ask me about his sketches, applications, design patents, or pricing — or choose any plan to book a call. Full Gemini AI conversation activates as soon as GEMINI_API_KEY is added in Netlify environment variables.",
    action: null,
  };
}

export default async (req: Request) => {
  if (req.method !== "POST") {
    return errorJson("Method not allowed", 405);
  }

  const body = await parseJsonBody<{ message?: unknown; history?: unknown }>(req);
  if (!body) {
    return errorJson("Invalid JSON body", 400);
  }

  const message = cleanText(body.message, 1200);
  if (!message) {
    return errorJson("Message cannot be empty", 400);
  }

  // Always handle Admin Panel voice/text wake phrase instantly & deterministically
  if (isAdminTrigger(message)) {
    return json({
      reply: "Opening your Admin Panel, Yash. Please sign in with your Admin ID and password to access your database and uploads.",
      action: { type: "open_admin" },
      aiPowered: true,
    });
  }

  // Load live catalog from DB (tolerate local dev without DB gracefully)
  let sketches: Awaited<ReturnType<typeof getLiveCatalog>>["sketches"] = [];
  let applications: Awaited<ReturnType<typeof getLiveCatalog>>["applications"] = [];
  try {
    const live = await getLiveCatalog();
    sketches = live.sketches;
    applications = live.applications;
  } catch (err) {
    console.warn("Could not fetch live catalog for Gini:", err);
  }

  const apiKey = Netlify.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    const fb = buildFallbackReply(message, sketches.length || 13, applications.length || 3);
    return json({ ...fb, aiPowered: false });
  }

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history: ChatTurn[] = rawHistory
    .slice(-12)
    .filter(
      (t): t is ChatTurn =>
        !!t &&
        typeof t === "object" &&
        ((t as ChatTurn).role === "user" || (t as ChatTurn).role === "assistant") &&
        typeof (t as ChatTurn).text === "string"
    )
    .map((t) => ({ role: t.role, text: cleanText(t.text, 1000) }));

  const contents = [
    ...history.map((t) => ({
      role: t.role === "assistant" ? "model" : "user",
      parts: [{ text: t.text }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const modelName = Netlify.env.get("GEMINI_MODEL") || "gemini-3.8-flash";
  const systemInstruction = buildSystemInstruction(sketches, applications);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction,
        temperature: 0.5,
        maxOutputTokens: 400,
        tools: [{ functionDeclarations: [BOOK_ORDER_DECL, NAVIGATE_DECL, OPEN_ADMIN_DECL] }],
      },
    });

    const fnCalls = response.functionCalls ?? [];
    let action: Record<string, unknown> | null = null;
    const toolNotes: string[] = [];

    if (fnCalls.length > 0) {
      const followUpParts: Array<Record<string, unknown>> = [];

      for (const call of fnCalls) {
        const args = (call.args ?? {}) as Record<string, unknown>;

        if (call.name === "open_admin_panel") {
          action = { type: "open_admin" };
          followUpParts.push({
            functionResponse: {
              name: "open_admin_panel",
              response: { opened: true, authRequired: "Admin Login ID and Password" },
            },
          });
        } else if (call.name === "navigate_section") {
          const sec = cleanText(args.section, 30).toLowerCase();
          const valid = new Set(["home", "about", "sketches", "applications", "patents", "pricing", "contact"]);
          if (valid.has(sec)) {
            action = { type: "navigate", section: sec };
          }
          followUpParts.push({
            functionResponse: {
              name: "navigate_section",
              response: { navigatedTo: sec },
            },
          });
        } else if (call.name === "book_order_call") {
          const customerName = cleanText(args.customer_name, 120);
          const customerPhone = cleanOptionalText(args.customer_phone, 40);
          const customerEmail = cleanOptionalText(args.customer_email, 160);
          const rawPlanType = cleanText(args.plan_type, 20).toLowerCase();
          const planType = rawPlanType === "sketch" || rawPlanType === "website" ? rawPlanType : "custom";
          const planTier = cleanText(args.plan_tier, 120) || (planType === "sketch" ? "A4 Realistic Sketch" : "Portfolio / Business Site");
          const priceLabel = cleanOptionalText(args.price_label, 60);
          const preferredCallSlot = cleanOptionalText(args.preferred_call_slot, 120);
          const projectDetails = cleanOptionalText(args.project_details, 2000);

          if (customerName.length < 2 || (!customerPhone && !customerEmail)) {
            followUpParts.push({
              functionResponse: {
                name: "book_order_call",
                response: {
                  ok: false,
                  error: "Need customer_name and at least one of customer_phone or customer_email before saving.",
                },
              },
            });
          } else if (customerEmail && !isValidEmail(customerEmail)) {
            followUpParts.push({
              functionResponse: {
                name: "book_order_call",
                response: { ok: false, error: "Invalid email format. Please ask customer to confirm their email or phone number." },
              },
            });
          } else {
            const orderRef = generateOrderRef();
            try {
              const db = getDb();
              const [saved] = await db.sql<OrderRow>`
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
                  'gini_assistant',
                  'call_scheduled'
                )
                RETURNING id, order_ref, plan_tier, preferred_call_slot
              `;
              action = {
                type: "order_created",
                orderRef: saved.order_ref,
                planTier: saved.plan_tier,
                preferredCallSlot: saved.preferred_call_slot,
              };
              toolNotes.push(`Order ${saved.order_ref} saved!`);
              followUpParts.push({
                functionResponse: {
                  name: "book_order_call",
                  response: {
                    ok: true,
                    order_ref: saved.order_ref,
                    plan_tier: saved.plan_tier,
                    preferred_call_slot: saved.preferred_call_slot,
                  },
                },
              });
            } catch (dbErr) {
              console.error("Gini book_order_call DB error:", dbErr);
              followUpParts.push({
                functionResponse: {
                  name: "book_order_call",
                  response: { ok: false, error: "Database temporarily unavailable. Please suggest using the Order button." },
                },
              });
            }
          }
        }
      }

      // Send tool results back to Gemini for a warm natural confirmation
      const modelContent = response.candidates?.[0]?.content;
      const followUp = await ai.models.generateContent({
        model: modelName,
        contents: [
          ...contents,
          ...(modelContent ? [modelContent] : []),
          { role: "user", parts: followUpParts as never },
        ],
        config: {
          systemInstruction,
          temperature: 0.4,
          maxOutputTokens: 250,
        },
      });

      const finalText =
        followUp.text?.trim() ||
        (action?.type === "order_created"
          ? `Wonderful! Your ${action.planTier} call request is saved under reference ${action.orderRef}. Yash will contact you shortly.`
          : action?.type === "open_admin"
            ? "Opening your Admin Panel, Yash. Please sign in to continue."
            : action?.type === "navigate"
              ? `Sure, taking you to the ${action.section} section.`
              : toolNotes.join(" ") || "Done!");

      return json({ reply: finalText, action, aiPowered: true, model: modelName });
    }

    const replyText =
      response.text?.trim() || "I am here to help! Ask me about Yash's sketches, applications, patents, or booking a call.";
    return json({ reply: replyText, action, aiPowered: true, model: modelName });
  } catch (err) {
    console.error("Gemini API error in /api/gini:", err);
    const fb = buildFallbackReply(message, sketches.length || 13, applications.length || 3);
    return json({
      ...fb,
      aiPowered: false,
      notice: "Gemini AI could not be reached right now — showing instant assistant reply.",
    });
  }
};

export const config: Config = {
  path: "/api/gini",
  method: "POST",
};
