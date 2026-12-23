"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Plus,
  Settings,
  Cpu,
  ShieldCheck,
  Search,
  Menu,
  X,
  LogOut,
  Files,
  BookOpen,
} from "lucide-react";
import { Brand } from "@/components/Brand";
const primary = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/workflows/new", label: "New workflow", icon: Plus },
  { href: "/investigations", label: "Ask your data", icon: Search },
  { href: "/data", label: "Your data", icon: Files },
];
const management = [
  { href: "/settings/models", label: "Models & usage", icon: Cpu },
  {
    href: "/settings/approvals",
    label: "Approval controls",
    icon: ShieldCheck,
  },
  { href: "/settings/memory", label: "Memory & history", icon: BookOpen },
  { href: "/settings", label: "Workspace settings", icon: Settings },
];
export function AppNavigation({
  email,
  organization,
}: {
  email: string;
  organization: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const links = (items: typeof primary) =>
    items.map(({ href, label, icon: Icon }) => {
      // A run's own page belongs to the overview it was opened from.
      const active =
        pathname === href ||
        (href === "/investigations" && pathname.startsWith("/investigations/")) ||
        (href === "/dashboard" &&
          pathname.startsWith("/workflows/") &&
          pathname !== "/workflows/new");
      return (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          aria-current={active ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] transition-colors focus-visible:outline-offset-[-2px] ${active ? "bg-accent-strong font-semibold text-on-accent" : "text-foreground hover:bg-card-hover"}`}
        >
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
          {label}
        </Link>
      );
    });
  return (
    <>
      <div className="on-teal no-print flex h-16 items-center justify-between px-5 md:hidden">
        <Brand href="/dashboard" className="min-h-11" />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="workspace-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          className="-mr-2.5 flex h-11 w-11 items-center justify-center"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      <aside
        id="workspace-nav"
        className={`${open ? "flex" : "hidden"} on-teal no-print z-30 w-full flex-col md:fixed md:inset-y-0 md:flex md:w-[var(--sidebar-width)] md:overflow-y-auto`}
      >
        <div className="hidden px-5 pb-5 pt-6 md:block">
          <Brand href="/dashboard" className="min-h-11" />
        </div>
        <p
          className="line-clamp-2 px-5 pb-2 text-[15px] leading-5 text-muted md:pb-4"
          title={organization}
        >
          {organization}
        </p>
        <nav className="flex flex-1 flex-col px-2.5" aria-label="Workspace">
          <div className="space-y-0.5">{links(primary)}</div>
          <div className="mt-6 space-y-0.5">{links(management)}</div>
        </nav>
        <div className="mt-6 px-2.5 pb-4">
          <p className="truncate px-3 pb-1 text-[13px] text-muted" title={email}>
            {email}
          </p>
          <SignOutButton redirectUrl="/login">
            <button
              type="button"
              className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-[15px] hover:bg-card-hover focus-visible:outline-offset-[-2px]"
            >
              <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
              Sign out
            </button>
          </SignOutButton>
          <Link
            href="/"
            className="flex min-h-11 items-center rounded-md px-3 text-[13px] text-muted hover:text-foreground focus-visible:outline-offset-[-2px]"
          >
            FinFlow website
          </Link>
        </div>
      </aside>
    </>
  );
}
