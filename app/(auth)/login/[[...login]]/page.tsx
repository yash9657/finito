import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { FormFallback } from "@/components/auth/FormFallback";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to FinFlow to open your workspace, review held items and continue your reconciliations.",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <SignIn
      path="/login"
      fallback={
        <FormFallback
          title="Sign in to FinFlow"
          subtitle="Use the account you signed up with."
          form="sign-in form"
          rows={[1]}
        />
      }
    />
  );
}
