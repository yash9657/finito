import type { Metadata } from "next";
import MemoryManager from "@/components/settings/MemoryManager";

export const metadata: Metadata = { title: "Memory & history" };

export default function MemorySettingsPage() {
  return (
    <div className="page-container min-w-0">
      <header className="mb-9">
        <h1 className="page-title">Memory & history</h1>
        <p className="page-description">
          Tell FinFlow how you like things done, and find questions and files
          from before.
        </p>
      </header>
      <MemoryManager />
    </div>
  );
}
