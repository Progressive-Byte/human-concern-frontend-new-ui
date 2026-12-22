"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, Download } from "lucide-react";
import { getAdminTransaction } from "@/services/admin";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { SourceBadge } from "@/components/common/SourceBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/utils/helpers";
import { goBackOr } from "@/utils/navigation";
import DonationStatusPill from "../components/DonationStatusPill";
import DownloadExcelDialog from "./DownloadExcelDialog";
import {
  computeAmounts,
  formatDateTime,
  hasAttribution,
  linkParamRows,
  providerReferenceLabel,
  utmRows,
} from "../transactionDetail/format";

function SectionCard({ title, children }) {
  return (
    <Card className="hc-animate-fade-up gap-0 py-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="px-5 pt-2 pb-5">{children}</CardContent>
    </Card>
  );
}

function Row({ label, value, hint }) {
  return (
    <div className="flex items-start justify-between gap-6 py-1.5 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 text-right">
        <span className="block break-words text-foreground">{value ?? "—"}</span>
        {hint ? <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </div>
  );
}

function TableEmpty({ text }) {
  return (
    <Empty className="border-0 py-6">
      <EmptyDescription>{text}</EmptyDescription>
    </Empty>
  );
}

const TransactionDetailClient = () => {
  const router = useRouter();
  const params = useParams();
  const transactionId = String(params?.transactionId || "");

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [excelOpen, setExcelOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminTransaction(transactionId);
      setDetail(res?.data ?? null);
    } catch (e) {
      setError(e?.message || "Could not load this transaction.");
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [transactionId]);

  useEffect(() => {
    load();
  }, [load]);

  const currency = detail?.transaction?.currency || "USD";
  const money = (v) => formatCurrency(v, currency);

  if (loading) {
    return (
      <main className="min-h-full min-w-0 space-y-4 bg-muted/40 p-4 md:p-6">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </main>
    );
  }

  if (error || !detail) {
    return (
      <main className="min-h-full min-w-0 space-y-3 bg-muted/40 p-4 md:p-6">
        <Alert variant="destructive">
          <AlertTitle>Transaction not available</AlertTitle>
          <AlertDescription>{error || "No transaction with this id."}</AlertDescription>
        </Alert>
        <button
          type="button"
          onClick={() => goBackOr(router, "/admin/donations")}
          className={buttonVariants({ variant: "outline" })}
        >
          Back to transactions
        </button>
      </main>
    );
  }

  const { transaction, donation, donor, campaign, form, causes, designations = [] } = detail;
  const amounts = computeAmounts(detail);
  const allocations = Array.isArray(causes?.allocations) ? causes.allocations : [];
  const giftAllocations = allocations.filter((a) => !(a && (a.isAddOn === true || a.addOnId)));
  const addons = Array.isArray(causes?.addons) ? causes.addons : [];
  const showAttribution = hasAttribution(donation);
  const lastTouch = utmRows(donation?.utm);
  const firstTouch = utmRows(donation?.firstTouch);
  const linkParams = linkParamRows(donation?.linkParams);
  const providerRef = providerReferenceLabel(transaction.provider);
  // Donation ID is shown only on this admin breakdown page. For a one-time gift it just repeats the
  // transaction, so it is shown only when one gift spans several payments.
  const showDonationId =
    Boolean(donation?.id) &&
    (transaction.transactionType !== "one_time" ||
      donation?.openEnded === true ||
      Number(transaction.installmentCount || 0) > 1);

  // One-time gifts are paid at checkout, so a due date only makes sense for scheduled payments.
  const showDueDate =
    Boolean(transaction.dueDate) &&
    (transaction.transactionType === "installment" ||
      transaction.transactionType === "split_parent" ||
      donation?.openEnded === true);

  const installmentLabel =
    transaction.installmentIndex != null
      ? `${transaction.installmentIndex}${
          donation?.openEnded ? " · Ongoing" : transaction.installmentCount ? ` of ${transaction.installmentCount}` : ""
        }`
      : "";

  return (
    <main className="min-h-full min-w-0 space-y-5 bg-muted/40 p-4 md:p-6">
      <div className="hc-animate-fade-up flex flex-col gap-4">
        <div>
          <button
            type="button"
            onClick={() => goBackOr(router, "/admin/donations")}
            className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2 gap-1 px-2" })}
          >
            <ChevronLeft />
            Transactions
          </button>
        </div>

        <Card className="hc-animate-fade-up gap-0 py-0 ring-0">
          <CardContent className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {money(amounts.total)}
                </div>
                <DonationStatusPill status={transaction.status} />
                {transaction.isMakeUp ? <StatusBadge tone="warning">Make-up payment</StatusBadge> : null}
                {transaction.reconciled ? <StatusBadge tone="success">Reconciled</StatusBadge> : null}
              </div>
              {designations.length ? (
                <div className="flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="text-muted-foreground">Designation:</span>
                  <span className="font-medium text-foreground">
                    {designations
                      .map((d) => (d.code ? `${d.name} (${d.code})` : d.name))
                      .join(", ")}
                  </span>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span>
                  Donation from{" "}
                  <span className="font-medium text-foreground">{donor?.name || "donor"}</span>
                </span>
                <span className="text-muted-foreground/40">·</span>
                <span>{formatDateTime(transaction.createdAt)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span>{providerRef.label}:</span>
                <span className="break-all rounded bg-muted px-1.5 py-0.5 font-mono text-foreground/80">
                  {transaction.providerTransactionId || transaction.id}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <SourceBadge source={donation?.source} />
              <Button onClick={() => setExcelOpen(true)} className="gap-2">
                <Download />
                Download Excel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <SectionCard title="Designation">
        {designations.length ? (
          <div className="flex flex-wrap gap-2">
            {designations.map((d) => (
              <span
                key={d.id || d.code || d.name}
                className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-sm text-foreground"
              >
                {d.name || d.code || "—"}
                {d.name && d.code ? (
                  <span className="font-mono text-xs text-muted-foreground">{d.code}</span>
                ) : null}
              </span>
            ))}
          </div>
        ) : (
          <TableEmpty text="No designation linked to this form." />
        )}
      </SectionCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Payment">
            <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              <Row
                label={providerRef.label}
                value={<span className="font-mono text-xs">{transaction.providerTransactionId || "—"}</span>}
                hint={providerRef.hint}
              />
              <Row label="Provider" value={<span className="capitalize">{transaction.provider || "—"}</span>} />
              <Row label="Type" value={(transaction.transactionType || "—").replace("_", " ")} />
              <Row label="Payment mode" value={(donation?.paymentMode || "—").replace("_", " ")} />
              <Row label="Status" value={<span className="capitalize">{transaction.status || "—"}</span>} />
              <Row label="Created" value={formatDateTime(transaction.createdAt)} />
              {installmentLabel ? <Row label="Installment" value={installmentLabel} /> : null}
              {showDueDate ? <Row label="Due date" value={formatDateTime(transaction.dueDate)} /> : null}
              <Row label="Transaction ID" value={<span className="text-xs text-muted-foreground">{transaction.id}</span>} />
              {showDonationId ? (
                <Row label="Donation ID" value={<span className="text-xs text-muted-foreground">{donation.id}</span>} />
              ) : null}
            </div>
          </SectionCard>

          <SectionCard title="Amounts">
            <div className="rounded-xl bg-muted/40 px-4 py-3">
              <Row label="Base amount" value={money(amounts.baseAmount)} />
              {amounts.addonsTotal > 0 ? <Row label="Add-ons" value={money(amounts.addonsTotal)} /> : null}
              {amounts.tipAmount > 0 ? (
                <Row
                  label={`Platform support${donation?.platformTipPercent != null ? ` (${donation.platformTipPercent}%)` : ""}`}
                  value={money(amounts.tipAmount)}
                />
              ) : null}
              {amounts.fees > 0 ? <Row label="Processing fee" value={`-${money(amounts.fees)}`} /> : null}
              {amounts.fees > 0 ? <Row label="Net amount" value={money(amounts.netAmount)} /> : null}
              <div className="mt-2 flex items-center justify-between gap-6 rounded-lg bg-card px-3 py-2.5">
                <span className="text-sm font-semibold text-foreground">Total charged</span>
                <span className="text-lg font-semibold tabular-nums text-foreground">{money(amounts.total)}</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Cause allocations">
            {giftAllocations.length ? (
              <Table>
                <TableHeader className="[&_tr]:border-b-0">
                  <TableRow className="border-0 hover:bg-transparent">
                    <TableHead className={tableHeadClass}>Cause code</TableHead>
                    <TableHead className={tableHeadClass}>Cause</TableHead>
                    <TableHead className={tableHeadRightClass}>Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {giftAllocations.map((a, i) => (
                    <TableRow key={`${a?.causeId || "alloc"}-${i}`} className="border-0 hover:bg-muted/40">
                      <TableCell className="h-11 px-4 py-0 font-medium">{a?.fundCode || "—"}</TableCell>
                      <TableCell className="h-11 whitespace-normal px-4 py-0">{a?.label || "—"}</TableCell>
                      <TableCell className="h-11 px-4 py-0 text-right tabular-nums">
                        {money(Number(a?.amount || 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <TableEmpty text="No fund allocations recorded on this payment." />
            )}
          </SectionCard>

          <SectionCard title="Add-ons">
            {addons.length ? (
              <Table>
                <TableHeader className="[&_tr]:border-b-0">
                  <TableRow className="border-0 hover:bg-transparent">
                    <TableHead className={tableHeadClass}>Add-on</TableHead>
                    <TableHead className={tableHeadRightClass}>Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {addons.map((a, i) => (
                    <TableRow key={`${a?.addOnId || "addon"}-${i}`} className="border-0 hover:bg-muted/40">
                      <TableCell className="h-11 whitespace-normal px-4 py-0">{a?.name || "Add-on"}</TableCell>
                      <TableCell className="h-11 px-4 py-0 text-right tabular-nums">
                        {money(Number(a?.amount || 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <TableEmpty
                text={
                  transaction.installmentIndex && transaction.installmentIndex > 1
                    ? "Add-ons were charged with the first payment."
                    : "No add-ons on this payment."
                }
              />
            )}
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard title="Donor">
            <Row
              label="Name"
              value={
                donor?.donorKey ? (
                  <Link
                    href={`/admin/donors/${encodeURIComponent(donor.donorKey)}`}
                    className="hover:underline"
                  >
                    {donor?.name || "—"}
                  </Link>
                ) : (
                  donor?.name || "—"
                )
              }
            />
            <Row label="Email" value={donor?.email || "—"} />
            {donor?.organization ? <Row label="Organization" value={donor.organization} /> : null}
            <Row label="Type" value={<span className="capitalize">{donor?.donorType || "—"}</span>} />
            <Row label="Marketing consent" value={donation?.marketingConsent ? "Yes" : "No"} />
          </SectionCard>

          <SectionCard title="Campaign & form">
            <Row
              label="Campaign"
              value={
                campaign?.id ? (
                  <Link
                    href={`/admin/campaigns/${campaign.id}`}
                    className={buttonVariants({ variant: "link", className: "h-auto justify-end whitespace-normal break-words p-0 text-right" })}
                  >
                    {campaign.name || "—"}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            <Row
              label="Form"
              value={
                form?.id ? (
                  <Link
                    href={`/admin/forms?q=${encodeURIComponent(form.name || form.slug || "")}`}
                    className={buttonVariants({ variant: "link", className: "h-auto justify-end whitespace-normal break-words p-0 text-right" })}
                  >
                    {form.name || form.slug || "—"}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            {form?.slug ? <Row label="Form slug" value={form.slug} /> : null}
            <Row label="Open-ended" value={donation?.openEnded ? "Yes" : "No"} />
          </SectionCard>

          {/* Attribution is only drawn when something was actually recorded. */}
          {showAttribution ? (
            <SectionCard title="Attribution">
              {lastTouch.length ? (
                <div className="mb-4">
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Last touch</div>
                  <div className="mt-1.5">
                    {lastTouch.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}

              {firstTouch.length ? (
                <div className="mb-4">
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">First touch</div>
                  <div className="mt-1.5">
                    {firstTouch.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}

              {linkParams.length ? (
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Link parameters</div>
                  <div className="mt-1.5">
                    {linkParams.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}
            </SectionCard>
          ) : (
            <SectionCard title="Attribution">
              <TableEmpty text="No attribution data recorded for this payment." />
            </SectionCard>
          )}
        </div>
      </div>

      <DownloadExcelDialog open={excelOpen} onClose={() => setExcelOpen(false)} transactionId={transactionId} />
    </main>
  );
};

export default TransactionDetailClient;
