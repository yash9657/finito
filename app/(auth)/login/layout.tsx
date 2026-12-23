import { AuthFrame } from "@/components/auth/AuthFrame";
import { AuthMachine, type TapeLine } from "@/components/auth/AuthMachine";

// demo-data/erp_export_demo.csv against bank_statement_demo.csv. The items add up to the difference.
const TAPE: TapeLine[] = [
  { label: "Ledger total", value: "2,254,700.43" },
  { label: "Bank, less one duplicate", value: "2,260,444.93" },
  { label: "Difference", value: "-5,744.50", total: true, red: true },
  { label: "Meridian wire, short by", value: "15.00" },
  { label: "Northwind, not on bank", value: "4,786.75" },
  { label: "Harbor Point, not on bank", value: "9,799.00" },
  { label: "Blue Ridge, not on bank", value: "21,530.00" },
  { label: "Northwind, not in ledger", value: "-27,634.25" },
  { label: "Acme, not in ledger", value: "-14,241.00" },
  { label: "Difference explained", value: "-5,744.50", total: true },
];

// In the layout, not the page: Clerk's steps change the URL and would remount a page.
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthFrame form={children}>
      <h2 id="auth-story-title">Your files, runs and approvals are where you left them</h2>
      <p>After you sign in, FinFlow opens your dashboard.</p>
      <AuthMachine
        display="-5,744.50"
        caption="Sample data, June 2026 reconciliation"
        lines={TAPE}
      />
    </AuthFrame>
  );
}
