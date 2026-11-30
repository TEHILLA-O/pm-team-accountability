import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["", "/people", "/blockers", "/reminders", "/report", "/settings", "/login"].map((path) => ({
    url: new URL(path || "/", base).toString(),
    changeFrequency: "daily",
    priority: path === "" ? 1 : 0.6,
  }));
}
