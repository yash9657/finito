import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Signed-in pages are not listed: they redirect to /login, which is marked noindex, and a
// crawler can only see that if it is allowed to follow the redirect.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
