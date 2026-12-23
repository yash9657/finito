/**
 * Figures printed on the home page tape.
 *
 * Source: the sample June 2026 files in demo-data/, read when the page is built and put
 * through the same parser and matcher the product uses. Nothing here is typed in by hand.
 * The results are checked against demo-data/expected-results.json, so a change to the data
 * or the matcher that alters them stops the build. As in the product, the net difference
 * leaves out the line the bank statement lists twice.
 */
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { daysBetween, matchAp, reconcile } from "@/lib/agents/matching";
import { parseFile } from "@/lib/csv/parser";
import type {
  ActualsLine,
  BankTxn,
  BudgetLine,
  ErpTxn,
  FileType,
  Invoice,
  PurchaseOrder,
} from "@/lib/types";
import expected from "@/demo-data/expected-results.json";
import { figure, type TapeLine } from "./tape";

function load<T>(file: string, type: FileType) {
  const parsed = parseFile(readFileSync(join(process.cwd(), "demo-data", file)), type, {
    filename: file,
  });
  return { rows: parsed.rows as unknown as T[], sha256: parsed.meta.sha256 };
}
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const cents = (rows: { amountCents: number }[]) => sum(rows.map((row) => row.amountCents));

function check(name: string, actual: number, wanted: number) {
  if (actual !== wanted) {
    throw new Error(`Home page sample figures: ${name} is ${actual}, expected ${wanted}`);
  }
}

/** "Vendor payment - Harbor Point Catering" to "Harbor Point Catering". */
const payee = (text: string) =>
  text
    .replace(/^(Vendor payment|Wire transfer|POS) (- |— )?/, "")
    .replace(/ - June 2026/, "")
    .replace(/ (adjustment|subscription renewal)$/, "");
/** Drops the trade and legal suffix so a reason fits beside the name on a phone. */
const short = (text: string) =>
  payee(text).replace(
    / (Supply|Industrial|Consulting|Traders|Catering|Logistics|Legal|Media|Robotics|Steelworks)\b.*$/,
    "",
  );

/* Reconciliation */
const erp = load<ErpTxn>("erp_export_demo.csv", "erp_export");
const bank = load<BankTxn>("bank_statement_demo.csv", "bank_statement");
const recon = reconcile(erp.rows, bank.rows);
const ledgerTotal = cents(erp.rows);
const bankTotal = cents(bank.rows) - cents(recon.duplicates);

const offAmount: TapeLine[] = [];
const offDate: TapeLine[] = [];
const notOnBank: TapeLine[] = [];
const paired = new Set<string>();
for (const entry of recon.unmatchedErp) {
  const twin = recon.unmatchedBank.find(
    (line) => !paired.has(line.id) && line.description === entry.description,
  );
  if (twin) paired.add(twin.id);
  if (!twin) {
    notOnBank.push({ label: `${short(entry.description)}, not on bank`, value: figure(entry.amountCents) });
  } else if (twin.amountCents !== entry.amountCents) {
    offAmount.push({
      label: `${short(entry.description)} wire, off by`,
      value: figure(entry.amountCents - twin.amountCents),
      tone: "flag",
    });
  } else {
    offDate.push({
      label: `${short(entry.description)}, ${daysBetween(entry.date, twin.date)} days apart`,
      value: figure(entry.amountCents),
    });
  }
}
const notInLedger = recon.unmatchedBank.filter((line) => !paired.has(line.id));
const flags = expected.reconciliation.flags;
check("matched pairs", recon.matchedPairs.length, expected.reconciliation.exactMatches);
check("net difference", ledgerTotal - bankTotal, expected.reconciliation.netDifferenceCents);
check("amount mismatches", offAmount.length, flags.amount_mismatch);
check("timing differences", offDate.length, flags.timing_difference);
check("missing from bank", notOnBank.length, flags.missing_from_bank);
check("missing from ledger", notInLedger.length, flags.missing_from_erp);
check("bank duplicates", recon.duplicates.length, flags.duplicate);

export const reconciliationTape: TapeLine[] = [
  { label: "Ledger total", value: figure(ledgerTotal) },
  { label: "Bank, less duplicate", value: figure(bankTotal) },
  { label: "Difference", value: figure(ledgerTotal - bankTotal), tone: "total" },
  ...offAmount,
  ...offDate,
  ...recon.duplicates.map((line) => ({
    label: `${payee(line.description)}, listed twice`,
    value: figure(line.amountCents),
  })),
  ...notOnBank,
  ...notInLedger.map((line) => ({
    label: `${short(line.description)}, not in ledger`,
    value: figure(line.amountCents),
  })),
];

/** The 50 ledger entries the "Run June" key adds up: label and whole cents. */
export const juneEntries = erp.rows.map(
  (row) => [payee(row.description), row.amountCents] as [string, number],
);

/* Invoice matching */
const invoices = load<Invoice>("invoices_demo.csv", "invoice");
const orders = load<PurchaseOrder>("purchase_orders_demo.csv", "po");
const ap = matchAp(invoices.rows, orders.rows);
const repeats = new Set(ap.duplicateInvoices.map((item) => item.id));
const orderFor = new Map(ap.matchedPairs.map((pair) => [pair.invoiceId, pair.poId]));
const overOrder = ap.candidatePairs.filter(
  (pair) => !pair.amountWithinTolerance && !repeats.has(pair.invoiceId) && !orderFor.has(pair.invoiceId),
);
const invoiceById = new Map(invoices.rows.map((row) => [row.id, row]));
const orderById = new Map(orders.rows.map((row) => [row.id, row]));
const overIds = new Set(overOrder.map((pair) => pair.invoiceId));
const noOrder = invoices.rows.filter(
  (row) => !orderFor.has(row.id) && !overIds.has(row.id) && !repeats.has(row.id),
);
const clear = invoices.rows.filter((row) => orderFor.has(row.id) && !repeats.has(row.id));
const held = expected.ap.holdBreakdown;
check("invoices without findings", clear.length, expected.ap.autoApprove);
check("invoices over their order", overOrder.length, held.amount_variance);
check("repeated invoices", repeats.size, held.duplicate_invoice);
check("invoices without an order", noOrder.length, held.no_matching_po);

export const invoiceTape: TapeLine[] = [
  ...overOrder.flatMap((pair): TapeLine[] => {
    const invoice = invoiceById.get(pair.invoiceId)!;
    const order = orderById.get(pair.poId)!;
    return [
      { label: `${short(invoice.vendorName)} invoice`, value: figure(invoice.amountCents) },
      { label: `${short(order.vendorName)} order`, value: figure(order.amountCents) },
      {
        label: "Over the order by",
        value: figure(invoice.amountCents - order.amountCents),
        tone: "flag-total",
      },
    ];
  }),
  ...[...repeats].map((id) => {
    const invoice = invoiceById.get(id)!;
    return { label: `${short(invoice.vendorName)}, possible repeat`, value: figure(invoice.amountCents) };
  }),
  ...noOrder.map((invoice) => ({
    label: `${short(invoice.vendorName)}, no order`,
    value: figure(invoice.amountCents),
  })),
  {
    label: "Invoices without findings",
    value: `${clear.length} of ${invoices.rows.length}`,
    tone: "total",
  },
];

/* Variance analysis */
const budget = load<BudgetLine>("budget_demo.csv", "budget");
const actuals = load<ActualsLine>("actuals_demo.csv", "actuals");
const variances = budget.rows
  .map((line) => {
    const actual = actuals.rows.find(
      (row) =>
        row.department === line.department && row.category === line.category && row.period === line.period,
    );
    if (!actual) throw new Error(`No actuals for ${line.department} ${line.category}`);
    return { ...line, variance: actual.actualAmountCents - line.budgetedAmountCents };
  })
  .sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance));
const material = expected.fpa.materialVariances;
const top = variances.slice(0, material.length);
top.forEach((line, i) => check(`variance ${i + 1}`, line.variance, material[i].varianceCents));
const netVariance = sum(variances.map((line) => line.variance));
check("net variance", netVariance, expected.fpa.netVarianceCents);
const budgetTotal = sum(budget.rows.map((line) => line.budgetedAmountCents));

export const varianceTape: TapeLine[] = [
  { label: "Actual spending", value: figure(budgetTotal + netVariance) },
  { label: "Budget", value: figure(budgetTotal) },
  { label: "Net over budget", value: figure(netVariance), tone: "flag-total" },
  ...top.map((line) => ({
    label: `${line.department} ${line.category.toLowerCase().split(" ")[0]}`,
    value: figure(line.variance),
  })),
  {
    label: `Other ${variances.length - top.length} lines`,
    value: figure(sum(variances.slice(top.length).map((line) => line.variance))),
  },
  { label: "Sum of the lines", value: figure(netVariance), tone: "total" },
];

/* Approvals and evidence: the largest invoice that matched its order exactly. */
const largest = [...clear].sort((a, b) => b.amountCents - a.amountCents)[0];
const largestOrder = orderById.get(orderFor.get(largest.id)!)!;
export const approvalTape: TapeLine[] = [
  { label: largest.invoiceNumber, value: figure(largest.amountCents) },
  { label: largestOrder.poNumber, value: figure(largestOrder.amountCents) },
  { label: "Difference", value: figure(largest.amountCents - largestOrder.amountCents), tone: "total" },
];
export const sourceFiles = [
  { name: "invoices_demo.csv", sha256: invoices.sha256 },
  { name: "purchase_orders_demo.csv", sha256: orders.sha256 },
];
