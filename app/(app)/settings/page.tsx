import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Organization, Profile, ProfileRole } from "@/lib/types";

export const metadata: Metadata = { title: "Workspace settings" };

const ROLES: Record<ProfileRole, { name: string; can: string }> = {
  admin: { name: "Administrator", can: "Runs, approves and changes settings" },
  reviewer: { name: "Reviewer", can: "Approves results and payments" },
  analyst: { name: "Analyst", can: "Uploads files and runs workflows" },
};

const PAGES = [
  {
    href: "/settings/models",
    name: "Models & usage",
    about: "Connect AI models and see how much they are used.",
  },
  {
    href: "/settings/approvals",
    name: "Approval controls",
    about: "Set amount limits, allowed counterparties and standing rules.",
  },
  {
    href: "/settings/memory",
    name: "Memory & history",
    about: "Save your preferences and find earlier questions and files.",
  },
];

export default async function SettingsPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();

  // RLS scopes both reads to the caller's org.
  const [
    { data: orgData, error: orgError },
    { data: membersData, error: membersError },
  ] = await Promise.all([
    supabase
      .from("organizations")
      .select("id, name, created_at")
      .limit(1)
      .maybeSingle<Organization>(),
    supabase
      .from("profiles")
      .select("id, email, org_id, role, created_at")
      .order("created_at", { ascending: true }),
  ]);

  const members = (membersData ?? []) as Profile[];

  return (
    <div className="page-container min-w-0">
      <h1 className="page-title">
        {orgError ? "Workspace settings" : (orgData?.name ?? "Workspace settings")}
      </h1>
      {orgError && (
        <p role="alert" className="mt-3 text-[15px] text-error">
          Your organization&apos;s details did not load. Reload the page to try
          again.
        </p>
      )}

      <section className="mt-10">
        <h2 className="section-title mb-3">
          {membersError
            ? "Members"
            : `${members.length} ${members.length === 1 ? "member" : "members"}`}
        </h2>
        {membersError ? (
          <p role="alert" className="text-[15px] text-error">
            The members did not load. Reload the page to try again.
          </p>
        ) : members.length === 0 ? (
          <p className="text-[15px] text-muted">No members found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden md:table-cell">
                  What they can do
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="text-[15px] [overflow-wrap:anywhere]">
                    {m.email}
                    {m.id === profile?.id && (
                      <span className="text-muted"> (you)</span>
                    )}
                  </TableCell>
                  <TableCell className="text-[15px]">
                    {ROLES[m.role].name}
                  </TableCell>
                  <TableCell className="hidden text-muted md:table-cell">
                    {ROLES[m.role].can}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <nav aria-label="Workspace configuration" className="mt-12">
        <h2 className="section-title mb-3">Other settings</h2>
        <ul className="max-w-2xl divide-y divide-border border-y border-border">
          {PAGES.map((page) => (
            <li key={page.href}>
              <Link
                href={page.href}
                className="block px-3 py-4 hover:bg-card-hover"
              >
                <span className="text-[17px] font-semibold text-accent underline underline-offset-4">
                  {page.name}
                </span>
                <span className="mt-1 block text-[15px] text-muted">
                  {page.about}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <SignOutButton redirectUrl="/login">
        <Button variant="outline" className="mt-10">
          Sign out
        </Button>
      </SignOutButton>
    </div>
  );
}
