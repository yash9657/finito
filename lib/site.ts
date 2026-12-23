/** Public site facts shared by metadata, the sitemap, robots and structured data. */
export const SITE_URL = "https://finfloww.xyz";
export const SITE_NAME = "FinFlow";
export const SITE_TITLE = "FinFlow: reconciliation, invoice matching and variance analysis";
export const SITE_DESCRIPTION =
  "Reconcile accounts, match invoices to purchase orders and explain budget variances, with every source row, calculation and approval on record.";

/** Pages for search engines. Each one must also be listed as public in middleware.ts. */
export const PUBLIC_PATHS = ["/", "/reconciliation", "/invoice-matching", "/variance-analysis"] as const;
export type PublicPath = (typeof PUBLIC_PATHS)[number];
