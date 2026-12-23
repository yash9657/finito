import { Brand } from "@/components/Brand";
import { AuthProvider } from "@/components/AuthProvider";
import "./auth.css";

// Per-request: Clerk reads the session, and the build has no Clerk keys.
export const dynamic = "force-dynamic";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="auth-page">
        <header className="auth-header on-teal">
          <Brand />
        </header>
        {children}
      </div>
    </AuthProvider>
  );
}
