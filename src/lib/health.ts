import { clickUpConfigured } from "@/lib/adapters/clickup";
import { gmailConfigured, notionConfigured, sheetsConfigured } from "@/lib/adapters/publish";
import { slackIsLive } from "@/lib/adapters/slack";
import { selectProvider } from "@/lib/ai/provider";
import { pgSql } from "@/db/pg";
import { sentryEnabled } from "@/lib/sentry";

export async function healthReport() {
  const persistence = await persistenceStatus();
  const provider = selectProvider();
  return {
    ok: persistence !== "error",
    service: "team-accountability",
    persistence,
    auth: process.env.ADMIN_PASSWORD ? "protected" : "demo",
    integrations: {
      clickup: clickUpConfigured() ? "live" : "demo",
      slack: slackIsLive() ? "live" : "demo",
      notion: notionConfigured() ? "live" : "demo",
      gmail: gmailConfigured() ? "live" : "demo",
      sheets: sheetsConfigured() ? "live" : "demo",
    },
    ai: provider === "fallback" ? "demo" : provider,
    sentry: sentryEnabled() ? "live" : "off",
  };
}

async function persistenceStatus(): Promise<"demo" | "postgres" | "error"> {
  if (!process.env.DATABASE_URL) return "demo";
  try {
    await pgSql().query("select 1 as ok");
    return "postgres";
  } catch {
    return "error";
  }
}
