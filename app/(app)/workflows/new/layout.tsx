import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "New workflow",
};

export default function NewWorkflowLayout({ children }: { children: React.ReactNode }) {
  return children;
}
