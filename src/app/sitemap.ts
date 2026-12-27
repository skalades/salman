import type { MetadataRoute } from "next";
import { getPublicSiteBaseUrl } from "@/lib/paths";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getPublicSiteBaseUrl();
  return [
    {
      url: `${siteUrl}/`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
  ];
}
