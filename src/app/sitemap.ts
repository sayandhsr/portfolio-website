import type { MetadataRoute } from "next";
import { PORTFOLIO } from "@/data/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const now = new Date();

  const home = {
    url: baseUrl,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 1,
  };

  const workRoutes = PORTFOLIO.projects.map((p) => ({
    url: `${baseUrl}/work/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  return [home, ...workRoutes];
}
