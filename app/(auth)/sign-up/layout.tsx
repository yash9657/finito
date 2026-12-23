import { AuthFrame } from "@/components/auth/AuthFrame";
import { AuthMachine, type TapeLine } from "@/components/auth/AuthMachine";

// demo-data/expected-results.json, reconciliation.
const TAPE: TapeLine[] = [
  { label: "Ledger export, rows", value: "50" },
  { label: "Bank statement, rows", value: "50" },
  { label: "Matched exactly", value: "44", total: true },
  { label: "Held for review, both files", value: "9", red: true },
];

export default function SignUpLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthFrame form={children}>
      <h2 id="auth-story-title">What happens after you sign up</h2>
      <ol>
        <li>You confirm your email address. FinFlow needs a verified one to open a workspace.</li>
        <li>FinFlow creates a private workspace the first time you sign in.</li>
        <li>You pick a workflow and upload your exports as CSV or Excel files.</li>
      </ol>
      <AuthMachine
        display="9"
        caption="Sample data, a first reconciliation"
        lines={TAPE}
      />
    </AuthFrame>
  );
}
