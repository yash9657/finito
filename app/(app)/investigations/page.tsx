import type { Metadata } from "next";
import { InvestigationList } from "@/components/investigation/InvestigationList";

export const metadata: Metadata = { title: "Ask your data" };

/** `/investigations`: ask a question, and see the ones already asked (Plan 5 §9). */
export default function InvestigationsPage() {
  return <InvestigationList />;
}
