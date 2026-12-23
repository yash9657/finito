import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/components/seo/metadata";
import { Questions, Siblings, Trail } from "@/components/workflow-pages/parts";
import styles from "@/components/workflow-pages/workflow.module.css";

export const metadata = pageMetadata({
  path: "/invoice-matching",
  title: "Invoice to PO matching with duplicate checks | FinFlow",
  description:
    "Check each invoice against its purchase order within 2%, spot suspected duplicates and missing orders, and have a person authorize each payment.",
});

// Rows from demo-data/invoices_demo.csv; reasons from lib/agents/matching.ts and
// splitApprovalQueue in lib/agents/ap-matching.ts run on the sample files.
const HELD = [
  {
    vendor: "Copperfield Legal LLP",
    number: "INV-2026-9217",
    amount: "43,200.00",
    why: "8% over its 40,000.00 order.",
  },
  {
    vendor: "Meridian Supply Corp",
    number: "INV-2026-9216",
    amount: "100,777.75",
    why: "Same vendor and amount as INV-2026-9201, dated 12 days earlier. That invoice already took the only Meridian order.",
  },
  { vendor: "Halcyon Media LLC", number: "INV-2026-9219", amount: "25,276.50", why: "No purchase order found." },
  { vendor: "Quantum Robotics Inc", number: "INV-2026-9218", amount: "26,847.99", why: "No purchase order found." },
  { vendor: "Titan Steelworks Co", number: "INV-2026-9220", amount: "82,168.25", why: "No purchase order found." },
];

export default function InvoiceMatchingPage() {
  return (
    <main id="main" className={styles.page}>
      <BreadcrumbJsonLd path="/invoice-matching" label="Invoice matching" />
      <section
        className={`pad ${styles.section} ${styles.orange}`}
        style={{ paddingTop: 24 }}
      >
        <Trail label="Invoice matching" />
        <div className={styles.desk}>
          <div>
            <h1 className={styles.title}>Match every invoice to its purchase order</h1>
            <p className={styles.lead}>
              This order was approved at 40,000.00 and the bill came in at 43,200.00. FinFlow finds the pair, works
              out the gap and holds the invoice until someone has dealt with it.
            </p>
            <Link className={`button ${styles.dark}`} href="/sign-up">
              Create an account
            </Link>
          </div>
          <div className={styles.documents}>
            <div className={`${styles.document} ${styles.order}`}>
              <h3>Purchase order</h3>
              <dl>
                <dt>Number</dt>
                <dd>PO-2026-5116</dd>
                <dt>Vendor</dt>
                <dd>Copperfield Legal LLP</dd>
                <dt>For</dt>
                <dd>Q2 raw materials restock</dd>
                <dt>Approved by</dt>
                <dd>M. Chen</dd>
                <dt>Amount</dt>
                <dd>40,000.00</dd>
              </dl>
              <div style={{ height: 40 }} />
            </div>
            <div className={`${styles.document} ${styles.invoice}`}>
              <h3>Invoice</h3>
              <dl>
                <dt>Number</dt>
                <dd>INV-2026-9217</dd>
                <dt>Vendor</dt>
                <dd>Copperfield Legal LLP</dd>
                <dt>For</dt>
                <dd>Raw materials Q2 restock order</dd>
                <dt>Amount</dt>
                <dd>43,200.00</dd>
              </dl>
              <div className={styles.over}>
                <span>Over the order by</span>
                <span>3,200.00</span>
              </div>
            </div>
            <div className={styles.sample}>Sample data, June 2026</div>
          </div>
        </div>
      </section>

      <section className={`pad ${styles.section} ${styles.white}`}>
        <div className={styles.stack}>
          <h2>Five of twenty stopped</h2>
          <table className={`${styles.ledger} ${styles.stackable}`}>
            <caption>
              <p>
                Sample data, checked as of June 2026. The other 15 invoices agreed with their orders and went
                forward for payment authorization, 976,980.98 in all.
              </p>
            </caption>
            <thead>
              <tr>
                <th scope="col">Invoice</th>
                <th scope="col" className={styles.why}>
                  Why it was held
                </th>
                <th scope="col" className={styles.num}>
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {HELD.map((row) => (
                <tr key={row.number}>
                  <th scope="row">
                    {row.vendor}
                    <small>{row.number}</small>
                  </th>
                  <td className={styles.why}>{row.why}</td>
                  <td className={styles.num}>{row.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            One invoice that passed was not identical to its order. Silverline Telecom billed 50,950.00 against
            50,000.00, which is 1.9% over and inside the allowance.
          </p>
        </div>
      </section>

      <section className={`pad ${styles.section} ${styles.split}`}>
        <div className={styles.stack}>
          <h2>What has to agree</h2>
          <p>
            <strong>The vendor.</strong> Names must be the same once punctuation and endings such as Inc, LLC and
            Corp are removed, so “Acme Industrial Inc” finds “Acme Industrial LLC”.
          </p>
          <p>
            <strong>The amount.</strong> The invoice may sit up to 2% above or below the order. The 2% is always
            taken from the order, never from the bill.
          </p>
          <p>
            <strong>The goods.</strong> The two line descriptions must share at least 30% of their words, in any
            order.
          </p>
          <p>
            Each order can be used once. When a vendor or amount looks close but the three tests are not all met, a
            language model gives an opinion on that pair. Anything it is less than highly confident about is held.
          </p>
        </div>
        <div className={styles.stack}>
          <h2>What else gets held</h2>
          <ul className={styles.plain}>
            <li>The same vendor and invoice number appear twice, even if the amount or date changed.</li>
            <li>The same vendor bills the same amount again within 30 days.</li>
            <li>The purchase order has no approver, or the approver field says something like “pending”.</li>
            <li>The due date has already passed on the day you run the check.</li>
            <li>The invoice is for zero or less, as with a credit note.</li>
          </ul>
          <p>
            A suspected duplicate is only a suspicion. Rent and retainers repeat too, so the invoice is held for
            someone to compare the documents.
          </p>
        </div>
      </section>

      <section className={`pad ${styles.section} ${styles.deep}`}>
        <div className={styles.split}>
          <h2>Passing the check does not authorize the payment</h2>
          <div>
            <p>
              On a new account, a person decides on every invoice that passes. You can add a rule for a named vendor
              or up to a set amount, put a ceiling on what rules may clear, and refuse anything above a hard limit.
              You can also require that whoever started the run is not the one who approves it.
            </p>
            <p>
              Each decision is kept with the invoice, its order and the reason. FinFlow does not send money: you
              pay from your own bank or accounting system.
            </p>
          </div>
        </div>
      </section>

      <section className={`pad ${styles.section} ${styles.white}`}>
        <h2>Questions from accounts payable</h2>
        <Questions
          items={[
            {
              q: "Is this three-way matching?",
              a: "No. It compares two documents, the invoice and the purchase order. FinFlow does not read goods receipts, so confirm delivery separately.",
            },
            {
              q: "What columns do I need?",
              a: "For invoices: number, vendor, line item, amount, invoice date and due date. For orders: number, vendor, line item, amount, issue date and approver. CSV and Excel both work, in US dollars.",
            },
            {
              q: "Can several invoices draw down one order?",
              a: "No. An order pairs with a single invoice, so part deliveries and blanket orders will be held as unmatched or over or under the amount.",
            },
            {
              q: "Does it read PDF invoices?",
              a: "Not in this workflow. It works from a spreadsheet with one row for each invoice.",
            },
            {
              q: "Does it notice an order raised after the invoice?",
              a: "No. Issue dates are read but not compared, so check for orders written after the fact yourself.",
            },
          ]}
        />
      </section>

      <section className={`pad ${styles.section} ${styles.blue}`}>
        <div className={styles.split}>
          <div className={styles.stack}>
            <h2>Check this week’s bills</h2>
            <p>Export your open invoices and purchase orders, and see which ones stop.</p>
            <Link className={`button ${styles.dark}`} href="/sign-up">
              Create an account
            </Link>
          </div>
          <Siblings
            items={[
              {
                href: "/reconciliation",
                label: "Reconciliation",
                text: "shows whether the payments you made reached the bank for the right amount.",
              },
              {
                href: "/variance-analysis",
                label: "Variance analysis",
                text: "shows what the spending did to each department’s budget.",
              },
            ]}
          />
        </div>
      </section>
    </main>
  );
}
