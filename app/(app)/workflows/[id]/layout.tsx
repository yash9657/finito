import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: "Workflow", template: `%s | ${SITE_NAME}` },
};

export default function WorkflowLayout({ children }: { children: React.ReactNode }) {
  return children;
}
