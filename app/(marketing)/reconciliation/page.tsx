import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/components/seo/metadata";
import { Questions, Siblings, Tape, Trail } from "@/components/workflow-pages/parts";
import styles from "@/components/workflow-pages/workflow.module.css";

export const metadata = pageMetadata({
  path: "/reconciliation",
  title: "Bank reconciliation from CSV and Excel exports | FinFlow",
  description:
    "Match ledger entries to bank lines by exact amount, date and description. See every open item, why it was held, and the difference to the cent.",
});

type Line = { text: string; ref: string; date: string; amount: string };
type Pair = { ledger: Line | string; bank: Line | string; verdict: string; detail: string; matched?: boolean };

// Rows from demo-data/erp_export_demo.csv and bank_statement_demo.csv; verdicts from
// lib/agents/matching.ts run on those two files.
const PAIRS: Pair[] = [
  {
    ledger: { text: "Datadog subscription", ref: "ERP-2026-04013", date: "Jun 2", amount: "48,997.25" },
    bank: { text: "Datadog subscription renewal", ref: "TXN80013", date: "Jun 2", amount: "48,997.25" },
    verdict: "Matched",
    detail: "Same amount, same day",
    matched: true,
  },
  {
    ledger: { text: "Payroll - June 2026 Cycle 1", ref: "ERP-2026-04026", date: "Jun 17", amount: "25,117.00" },
    bank: { text: "ACH Payroll June 2026 Cycle 1", ref: "TXN80026", date: "Jun 19", amount: "25,117.00" },
    verdict: "Matched",
    detail: "Same amount, two days apart",
    matched: true,
  },
  {
    ledger: { text: "Vendor payment - Acme Industrial LLC", ref: "ERP-2026-04045", date: "Jun 18", amount: "30,632.99" },
    bank: { text: "Vendor payment - Acme Industrial LLC", ref: "TXN80045", date: "Jun 24", amount: "30,632.99" },
    verdict: "Second look",
    detail: "Six days apart, past the three-day limit",
  },
  {
    ledger: { text: "Wire transfer — Meridian Supply Co", ref: "ERP-2026-04047", date: "Jun 9", amount: "12,500.00" },
    bank: { text: "Wire transfer — Meridian Supply Co", ref: "TXN80047", date: "Jun 9", amount: "12,485.00" },
    verdict: "Held",
    detail: "15.00 apart, so it stays open",
  },
  {
    ledger: { text: "Vendor payment - Harbor Point Catering", ref: "ERP-2026-04049", date: "Jun 23", amount: "9,799.00" },
    bank: "Nothing on the statement",
    verdict: "Missing from bank",
    detail: "Possibly not cleared yet",
  },
  {
    ledger: "Nothing in the ledger",
    bank: { text: "POS Northwind Traders LLC adjustment", ref: "TXN80048", date: "Jun 27", amount: "27,634.25" },
    verdict: "Missing from ledger",
    detail: "Possibly never recorded",
  },
  {
    ledger: "Already paired with the first copy",
    bank: { text: "Atlassian subscription renewal", ref: "TXN80008", date: "Jun 12", amount: "51,520.25" },
    verdict: "Repeated line",
    detail: "Left out of the bank total",
  },
];

function Side({ line }: { line: Line | string }) {
  if (typeof line === "string") return <div className={styles.empty}>{line}</div>;
  return (
    <div className={styles.strip}>
      <b>{line.text}</b>
      <span>{line.amount}</span>
      <span>
        {line.date}, <i>{line.ref}</i>
      </span>
    </div>
  );
}

export default function ReconciliationPage() {
  return (
    <main id="main" className={styles.page}>
      <BreadcrumbJsonLd path="/reconciliation" label="Reconciliation" />
      <section className={`pad ${styles.section}`} style={{ paddingTop: 24 }}>
        <Trail label="Reconciliation" />
        <h1 className={styles.title}>Reconcile the ledger to the bank statement</h1>
        <p className={styles.lead}>
          Upload an ERP or general ledger export and a bank statement. FinFlow pairs the lines that agree, then
          shows you each one that does not and what is wrong with it.
        </p>
        <Link className="button" href="/sign-up">
          Create an account
        </Link>
      </section>

      <section className="pad" aria-labelledby="pairs-title">
        <h2 id="pairs-title" style={{ marginBottom: 20 }}>
          Seven lines from a sample June
        </h2>
        <p style={{ marginBottom: 40 }}>
          The sample files hold 50 ledger entries and 50 bank lines. The matching rules pair 44 of them without
          help. Two of those pairs are shown here, followed by one of each kind of problem.
        </p>
        <div className={styles.pairsHead} aria-hidden="true">
          <span>Ledger</span>
          <span>Bank</span>
        </div>
        <ul className={styles.pairs}>
          {PAIRS.map((pair, index) => (
            <li key={index} className={pair.matched ? styles.matched : undefined}>
              <Side line={pair.ledger} />
              <div className={styles.verdict}>
                <b>{pair.verdict}</b>
                {pair.detail}
              </div>
              <Side line={pair.bank} />
            </li>
          ))}
        </ul>
      </section>

      <section className={`pad ${styles.section} ${styles.split}`}>
        <div className={styles.stack}>
          <h2>The difference has to explain itself</h2>
          <p>
            A net difference on its own tells you little. In the sample month it is 5,744.50, and the open items
            account for all of it: three payments the bank has not shown, two bank lines the ledger never
            recorded, and 15.00 on one wire.
          </p>
          <p>
            Two vendor payments that cleared six days late are also worth a look, but they add nothing to the
            difference because the amounts agree.
          </p>
        </div>
        <Tape
          caption="Sample data, June 2026. Every total is added up in code, in whole cents."
          lines={[
            { label: "Ledger", amount: "2,254,700.43" },
            { label: "Bank, less repeat", amount: "2,260,444.93" },
            { label: "Difference", amount: "-5,744.50", kind: "total" },
            { label: "Only in ledger (3)", amount: "36,115.75" },
            { label: "Only on bank (2)", amount: "-41,875.25" },
            { label: "Meridian wire", amount: "15.00" },
            { label: "Explained", amount: "-5,744.50", kind: "total" },
          ]}
        />
      </section>

      <section className={`pad ${styles.section} ${styles.white}`}>
        <div className={styles.split}>
          <div className={styles.stack}>
            <h2>How two lines become a pair</h2>
            <ol className={styles.steps}>
              <li>
                Repeated bank lines come out first. A line counts as a repeat only when its transaction ID, date,
                amount and description all match an earlier one.
              </li>
              <li>
                A ledger entry and a bank line pair up when the amounts are equal to the cent, the dates are no
                more than three days apart, and the descriptions share at least half their words. Filler such as
                “payment” and “LLC” is ignored.
              </li>
              <li>
                What is left gets a wider search: the same amount on any date, or similar wording with amounts
                within 5%. A language model reads only those candidates and says which look like the same
                transaction.
              </li>
              <li>
                The model cannot close a gap. If the two amounts differ by even a cent, both lines stay open for a
                person.
              </li>
            </ol>
          </div>
          <div className={styles.stack}>
            <h2>What to put in the files</h2>
            <p>
              Your ledger export needs a date, description, amount and reference number. The bank statement needs a
              date, description, amount and transaction ID. Common variants such as “posting date”, “memo” and
              “amt” are recognized.
            </p>
            <p>
              Use CSV or Excel, up to 10 MB a file. In a workbook, FinFlow reads the first sheet. If a row has a
              date or amount it cannot read, the run stops until you correct it, so nothing drops out of the totals
              unnoticed.
            </p>
            <h3>Then a person signs it off</h3>
            <p>
              A reviewer reads the open items and approves the report, rejects it or asks for changes. The
              decision is recorded, and an approved report downloads as an Excel workbook.
            </p>
          </div>
        </div>
      </section>

      <section className={`pad ${styles.section}`}>
        <h2>Before you try it on a real month</h2>
        <Questions
          items={[
            {
              q: "Does FinFlow connect to my bank or ERP?",
              a: "No. You export files from both and upload them. FinFlow does not post journal entries back either.",
            },
            {
              q: "Can one deposit match several ledger entries?",
              a: "Not today. Matching is one line to one line, so a batched deposit and the entries behind it will all show as open.",
            },
            {
              q: "What if payments are negative in one file?",
              a: "Make the signs agree before uploading. An entry of 500.00 and a bank line of -500.00 are treated as different amounts.",
            },
            {
              q: "Which currencies work?",
              a: "US dollars only. If a currency column says anything else, the row is rejected and no conversion is attempted.",
            },
            {
              q: "How large can a month be?",
              a: "Ledger rows multiplied by bank rows can reach two million, which is about 1,400 lines on each side. Split a busier month by account or by week.",
            },
          ]}
        />
      </section>

      <section className={`pad ${styles.section} ${styles.orange}`}>
        <div className={styles.split}>
          <div className={styles.stack}>
            <h2>Run last month and see what is left</h2>
            <Link className="button" href="/sign-up">
              Create an account
            </Link>
          </div>
          <Siblings
            items={[
              {
                href: "/invoice-matching",
                label: "Invoice matching",
                text: "checks a bill against its purchase order before it becomes a line in this ledger.",
              },
              {
                href: "/variance-analysis",
                label: "Variance analysis",
                text: "compares the month’s actuals with the budget once the books agree.",
              },
            ]}
          />
        </div>
      </section>
    </main>
  );
}
