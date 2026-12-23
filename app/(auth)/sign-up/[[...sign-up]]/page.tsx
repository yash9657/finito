import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import { FormFallback } from "@/components/auth/FormFallback";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a FinFlow account. Confirm your email, get a private workspace and upload CSV or Excel exports.",
  robots: { index: false, follow: true },
};

export default function SignUpPage() {
  return (
    <SignUp
      path="/sign-up"
      fallback={
        <FormFallback
          title="Create your FinFlow account"
          subtitle="You will need access to your email to finish."
          form="sign-up form"
          rows={[2, 1, 1]}
        />
      }
    />
  );
}
