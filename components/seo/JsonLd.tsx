import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, type PublicPath } from "@/lib/site";

/** Escapes "<" so no value can close the script element early. */
function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/**
 * WebSite gives Google the site name and Organization the logo.
 * SoftwareApplication is left out on purpose: Google requires a price and a rating or review
 * for it, and FinFlow has published neither.
 */
export function HomeJsonLd() {
  const organization = `${SITE_URL}/#organization`;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": organization,
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            logo: `${SITE_URL}/apple-icon.png`,
            description: SITE_DESCRIPTION,
          },
          {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            inLanguage: "en-US",
            publisher: { "@id": organization },
          },
        ],
      }}
    />
  );
}

/** Pairs with the visible trail in components/workflow-pages/parts.tsx. */
export function BreadcrumbJsonLd({ path, label }: { path: PublicPath; label: string }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: label, item: `${SITE_URL}${path}` },
        ],
      }}
    />
  );
}
