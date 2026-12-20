import type { GiniAction, PortfolioPayload } from "../types";

export interface LocalGiniResult {
  reply: string;
  action: GiniAction | null;
  openOrderPlanType?: "sketch" | "website";
}

export function buildLocalGiniReply(rawText: string, portfolio: PortfolioPayload): LocalGiniResult {
  const t = rawText.toLowerCase().trim();
  const { profile, sketches, applications, patents } = portfolio;

  // Greetings
  if (/^(hi|hello|hey|namaste|good\s*(morning|afternoon|evening))\b/.test(t) && t.length < 40) {
    return {
      reply:
        "Hello! I'm Gini, Yash Jadhav's assistant. I can tell you about his sketches, software applications, design patents, or pricing — and help you arrange a call for an order.",
      action: null,
    };
  }

  // Identity
  if (/\b(who are you|your name|what is your name|about gini)\b/.test(t)) {
    return {
      reply:
        "I am Gini, Yash Jadhav's virtual assistant. I help visitors explore his portfolio and book calls for custom sketches or websites on his behalf.",
      action: null,
    };
  }

  // Arrange call / order
  if (/\b(arrange.*call|book.*call|schedule.*call|place.*order|order.*now|hire|want.*sketch|want.*website|buy.*sketch|need.*website)\b/.test(t)) {
    const wantsWebsite = /\b(web|website|site|app|application|software|api|portal)\b/.test(t);
    const planType = wantsWebsite ? "website" : "sketch";
    return {
      reply: wantsWebsite
        ? "I'd be happy to arrange a call with Yash for your website project! Website plans start at 6,000 rupees for portfolios and 15,000 rupees for full-stack web apps. I've opened the booking form so you can pick your plan and preferred call time."
        : "I'd love to arrange a call with Yash for your custom sketch! A4 realistic portraits start at 2,000 rupees and A3 master portraits at 4,000 rupees. I've opened the booking form so you can share your preferred call time.",
      action: { type: "navigate", section: "pricing" },
      openOrderPlanType: planType,
    };
  }

  // Patents
  if (/\b(patent|patents|design registration|hoverboard|drone|bird|robot|certificate)\b/.test(t)) {
    const titles = patents.map((p) => `${p.title} (Design No. ${p.id})`).join(", ");
    return {
      reply: `Yash holds ${patents.length} registered Government of India Design Patents: ${titles}. Scrolling you to the Patents section so you can inspect the certificates.`,
      action: { type: "navigate", section: "patents" },
    };
  }

  // Specific sketch lookups
  const matchedSketch = sketches.find((s) => {
    const titleWords = s.title.toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
    return titleWords.some((w) => t.includes(w)) || (t.includes("krishna") && s.title.toLowerCase().includes("gopal"));
  });
  if (matchedSketch && /\b(sketch|draw|drawing|art|portrait|tell me|show|about)\b/.test(t)) {
    return {
      reply: `${matchedSketch.title} is a ${matchedSketch.category.toLowerCase()} piece${matchedSketch.medium ? ` drawn with ${matchedSketch.medium}` : ""}${matchedSketch.price_label ? `, priced ${matchedSketch.price_label}` : ""}. ${matchedSketch.description || ""} Taking you to the Sketches gallery.`,
      action: { type: "navigate", section: "sketches" },
    };
  }

  // Specific application lookups
  const matchedApp = applications.find((a) => {
    const words = a.title.toLowerCase().split(/\s+/).filter((w) => w.length >= 4 && w !== "system");
    return words.some((w) => t.includes(w));
  });
  if (matchedApp) {
    return {
      reply: `${matchedApp.title} is built with ${matchedApp.tech_stack.join(", ")}. ${matchedApp.description} Taking you to the Applications section.`,
      action: { type: "navigate", section: "applications" },
    };
  }

  // Pricing / Plans
  if (/\b(price|pricing|plan|plans|cost|charge|rate|how much|budget|fee|rupee)\b/.test(t)) {
    return {
      reply:
        "A4 realistic sketches start at 2,000 rupees and A3 master portraits at 4,000 rupees. Portfolio or business websites start at 6,000 rupees, and full-stack web apps with databases and APIs start at 15,000 rupees. Let me show you the Plans section.",
      action: { type: "navigate", section: "pricing" },
    };
  }

  // Contact
  if (/\b(contact|phone|number|call yash|whatsapp|email|mail|location|address|where)\b/.test(t)) {
    return {
      reply: `You can reach Yash at ${profile.phone}, on WhatsApp, or by email at ${profile.email}. He is based in ${profile.location}. Taking you to the Contact section.`,
      action: { type: "navigate", section: "contact" },
    };
  }

  // Sketches gallery
  if (/\b(sketch|sketches|drawing|drawings|art|artwork|gallery|portrait|portraits|anime|devotional)\b/.test(t)) {
    return {
      reply: `Yash has ${sketches.length} curated sketches across devotional, portrait, anime, and landscape categories. Opening the Sketches gallery for you now.`,
      action: { type: "navigate", section: "sketches" },
    };
  }

  // Applications / projects
  if (/\b(app|apps|application|applications|project|projects|software|portfolio work)\b/.test(t)) {
    const names = applications.map((a) => a.title).join(", ");
    return {
      reply: `Yash has ${applications.length} featured applications: ${names}. Scrolling to the Applications section now.`,
      action: { type: "navigate", section: "applications" },
    };
  }

  // About / skills / experience / education / resume
  if (/\b(yash|about|skill|skills|resume|cv|education|college|degree|experience|job|intern|ciit|snjb|tech|stack|dotnet|net|sql)\b/.test(t)) {
    return {
      reply: `${profile.fullName} is a 2024 B.E. Computer Engineering graduate from SNJB and a certified .NET Full Stack Developer from CIIT Institute, Pune. He specializes in HTML, CSS, JavaScript, ASP.NET Core, Web API, SQL Server, realistic sketching, and holds ${patents.length} Indian design patents.`,
      action: { type: "navigate", section: "about" },
    };
  }

  // Time / Date
  if (/\btime\b/.test(t)) {
    return { reply: `The current time is ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`, action: null };
  }
  if (/\bdate\b/.test(t)) {
    return { reply: `Today's date is ${new Date().toLocaleDateString()}.`, action: null };
  }

  // Home
  if (/\b(home|top|start)\b/.test(t)) {
    return { reply: "Taking you back to the top of the portfolio.", action: { type: "navigate", section: "home" } };
  }

  return {
    reply:
      "I can help you explore Yash's sketches, software applications, 3 design patents, experience, and pricing — or say 'arrange a call' to book a sketch or website order.",
    action: null,
  };
}
