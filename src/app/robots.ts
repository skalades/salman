import type { MetadataRoute } from "next";
import { BASE_PATH, getPublicSiteBaseUrl, withBasePath } from "@/lib/paths";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getPublicSiteBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: BASE_PATH ? `${BASE_PATH}/` : "/",
        disallow: [withBasePath("/admin"), withBasePath("/api/")],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
