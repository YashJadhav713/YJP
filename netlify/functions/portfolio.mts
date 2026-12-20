import type { Config } from "@netlify/functions";
import { errorJson, json } from "./_shared/http.mts";
import { getLiveCatalog, YASH_PROFILE } from "./_shared/portfolioData.mts";

export default async (req: Request) => {
  if (req.method !== "GET") {
    return errorJson("Method not allowed", 405);
  }
  try {
    const { sketches, applications } = await getLiveCatalog();
    return json({
      sketches,
      applications,
      patents: YASH_PROFILE.patents,
      plans: YASH_PROFILE.plans,
      profile: YASH_PROFILE,
    });
  } catch (err) {
    console.error("GET /api/portfolio failed:", err);
    return errorJson("Failed to load portfolio data", 500);
  }
};

export const config: Config = {
  path: "/api/portfolio",
  method: "GET",
};
