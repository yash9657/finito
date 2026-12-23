import type { MetadataRoute } from "next";
import { PUBLIC_PATHS, SITE_URL } from "@/lib/site";

// No lastModified: Google only uses it when it is reliably accurate, and nothing here tracks
// when a page's content last changed. Google ignores priority and changeFrequency.
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` }));
}
