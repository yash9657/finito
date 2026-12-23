import type { Metadata } from "next";
import { SITE_NAME, type PublicPath } from "@/lib/site";

const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "An orange adding machine printing a paper tape of sample ledger totals, beside the words Check our arithmetic.",
};

/**
 * Next.js replaces a parent's whole openGraph object when a page sets its own, so every public
 * page builds the full set here, image included.
 */
export function pageMetadata({
  path,
  title,
  description,
}: {
  path: PublicPath;
  /** The full title, brand name included. */
  title: string;
  description: string;
}): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      url: path,
      title,
      description,
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
  };
}
