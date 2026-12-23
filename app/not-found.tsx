import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/Brand";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className="on-teal flex min-h-screen flex-col px-5 py-4 sm:px-[5vw]">
      <Brand className="min-h-11 self-start" />
      <div className="my-auto py-16">
        <h1 className="text-[clamp(44px,7vw,104px)] leading-[0.95] font-bold">There is no page here</h1>
        <p className="mt-6 max-w-[30em] text-lg">
          The address may be mistyped, or the page may have moved. Nothing in your workspace has changed.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-14 items-center rounded-full bg-accent px-8 text-lg font-bold text-on-accent hover:bg-accent-strong"
        >
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
