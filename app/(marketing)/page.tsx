import type { Metadata } from "next";
import Link from "next/link";
import { AddingMachine } from "@/components/marketing/AddingMachine";
import { PrintedLines } from "@/components/marketing/PrintedLines";
import {
  approvalTape,
  invoiceTape,
  juneEntries,
  reconciliationTape,
  sourceFiles,
  varianceTape,
} from "@/components/marketing/demo-figures";
import { HomeJsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/components/seo/metadata";

// The tape is computed from demo-data/ once, when the site is built.
export const dynamic = "force-static";

export const metadata: Metadata = pageMetadata({
  path: "/",
  title: "FinFlow: account reconciliation that shows its arithmetic",
  description:
    "Reconcile ledger exports against bank statements, match invoices to purchase orders and explain budget variances. Code does the sums, and people approve.",
});

const FILES = [
  {
    workflow: "Reconciliation",
    file: "Ledger export",
    columns: "Date, description, amount, reference number",
  },
  {
    workflow: "Reconciliation",
    file: "Bank statement",
    columns: "Date, description, amount, transaction ID",
  },
  {
    workflow: "Invoice matching",
    file: "Invoices",
    columns: "Invoice number, vendor, line item, amount, invoice date, due date",
  },
  {
    workflow: "Invoice matching",
    file: "Purchase orders",
    columns: "PO number, vendor, line item, amount, issue date, approver",
  },
  {
    workflow: "Variance analysis",
    file: "Budget",
    columns: "Department, category, budgeted amount, period",
  },
  {
    workflow: "Variance analysis",
    file: "Actuals",
    columns: "Department, category, actual amount, period",
  },
];

export default function Home() {
  return (
    <main id="main">
      <HomeJsonLd />
      <section className="hero pad">
        <div className="hero-copy">
          <h1>Account reconciliation that shows its arithmetic</h1>
          <p>
            FinFlow checks your ledger against the bank, matches invoices to purchase orders and
            explains budget variances. Code does the adding up and prints every step.
          </p>
          <Link className="button" href="/sign-up">
            Create an account
          </Link>
          <p className="hero-note">
            The machine works. Type an amount, or run the sample ledger for June 2026.
          </p>
        </div>
        <AddingMachine entries={juneEntries} />
      </section>

      <section className="leg pad">
        <div className="leg-copy">
          <h2>Nine items in June did not reconcile</h2>
          <p>
            The sample month has 50 ledger entries and 50 bank lines. FinFlow paired 44 of them on
            amount, date and description. The other nine items are printed here with the reason each
            one is open, and your team decides what to do about them.
          </p>
          <Link href="/reconciliation">How account reconciliation works</Link>
        </div>
        <div className="paper">
          <PrintedLines lines={reconciliationTape} />
        </div>
      </section>

      <section className="leg pad">
        <div className="leg-copy">
          <h2>Five of 20 invoices were held for review</h2>
          <p>
            Checked as of June 2026, 15 of the sample invoices agreed with their orders. Each one is
            compared with its purchase order and with the other invoices in the file.
            A difference of more than 2%, a possible repeat or a missing order holds the invoice
            until someone has looked at it.
          </p>
          <Link href="/invoice-matching">How invoice and purchase order matching works</Link>
        </div>
        <div className="paper">
          <PrintedLines lines={invoiceTape} />
        </div>
      </section>

      <section className="leg pad">
        <div className="leg-copy">
          <h2>Budget variances are worked out before a word is written</h2>
          <p>
            Code calculates and ranks every difference between budget and actuals. A model then
            drafts commentary from those figures, and your team adds the business reason.
          </p>
          <Link href="/variance-analysis">How budget variance analysis works</Link>
        </div>
        <div className="paper">
          <PrintedLines lines={varianceTape} />
        </div>
      </section>

      <section className="leg pad">
        <div className="leg-copy">
          <h2>A person approves, and the record is kept</h2>
          <p>
            An invoice payment waits for a person unless you have written a rule that covers it. You
            can set an amount above which nothing is approved, and require an approver other than the
            person who started the run.
          </p>
          <p>
            The Excel report lists the decisions along with a SHA-256 fingerprint of each source
            file. FinFlow records the authorization. It does not send the payment.
          </p>
        </div>
        <div className="paper paper-end">
          <PrintedLines lines={approvalTape} />
          <dl className="fingerprints">
            {sourceFiles.map((file) => (
              <div key={file.name}>
                <dt>{file.name}</dt>
                <dd>{file.sha256}</dd>
              </div>
            ))}
          </dl>
          <p className="signature">Approved by</p>
        </div>
      </section>

      <section className="files pad">
        <div className="files-copy">
          <h2>It takes the files you already export</h2>
          <p>
            Each workflow reads two CSV or Excel files with the columns listed here. Common
            variations on the column names are recognized, and rows that cannot be read are reported
            back to you.
          </p>
          <p>
            For open questions, the data library also takes multi-sheet workbooks, JSON, text,
            Markdown and PDFs with embedded text. Answers cite the sources they came from.
          </p>
        </div>
        <table>
          <caption className="sr-only">Files and columns for each workflow</caption>
          <thead>
            <tr>
              <th scope="col">File</th>
              <th scope="col">Used for</th>
              <th scope="col">Columns</th>
            </tr>
          </thead>
          <tbody>
            {FILES.map((row) => (
              <tr key={row.file}>
                <th scope="row">{row.file}</th>
                <td>{row.workflow}</td>
                <td>{row.columns}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="closing pad">
        <h2>Run your own month</h2>
        <p>Start with one ledger export and one bank statement.</p>
        <Link className="button" href="/sign-up">
          Create an account
        </Link>
      </section>
    </main>
  );
}
