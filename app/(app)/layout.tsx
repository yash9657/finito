import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { SignOutButton } from "@clerk/nextjs";
import { createClient } from "@/lib/supabase/server";
import { SITE_NAME } from "@/lib/site";
import { getCurrentProfile } from "@/lib/auth";
import { Brand } from "@/components/Brand";
import { AppNavigation } from "@/components/AppNavigation";
import { WorkspaceActivity } from "@/components/WorkspaceActivity";
import { Button } from "@/components/ui/button";
import { AuthProvider } from "@/components/AuthProvider";

// Per-user pages: never prerendered, and the build has no Clerk keys.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  // Restated because a plain string here would drop the root template for the pages below.
  title: { default: `Workspace | ${SITE_NAME}`, template: `%s | ${SITE_NAME}` },
  robots: { index: false, follow: false },
};

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  if (!profile) {
    if (!(await auth()).userId) redirect("/login");
    // Signed in, but no workspace: a redirect to /login would bounce straight back here.
    return (
      <AuthProvider>
        <header className="on-teal px-5 py-3.5 sm:px-9">
          <Brand className="min-h-11" />
        </header>
        <main className="page-container">
          <h1 className="page-title">Verify your email to open FinFlow</h1>
          <p className="page-description">
            Your workspace opens once the email address on your account is
            verified. Sign out, sign in again and finish the verification step. If
            you have already done that, reload this page in a minute.
          </p>
          <SignOutButton redirectUrl="/login">
            <Button variant="outline" className="mt-6">
              Sign out
            </Button>
          </SignOutButton>
        </main>
      </AuthProvider>
    );
  }
  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("id,name")
    .limit(1)
    .maybeSingle();
  return (
    <AuthProvider>
      <div className="min-h-dvh bg-background text-foreground">
        <WorkspaceActivity
          identity={`${org?.id ?? "workspace"}:${profile.id}`}
        />
        <a className="skip-link" href="#workspace-main">
          Skip to workspace content
        </a>
        <AppNavigation
          email={profile.email}
          organization={org?.name ?? "Your workspace"}
        />
        <div className="workspace-body md:pl-[var(--sidebar-width)]">
          <main id="workspace-main" className="min-w-0">
            {children}
          </main>
        </div>
      </div>
    </AuthProvider>
  );
}
