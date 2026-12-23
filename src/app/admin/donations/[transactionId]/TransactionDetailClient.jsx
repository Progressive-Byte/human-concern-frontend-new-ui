"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, Copy, Download } from "lucide-react";
import { getAdminTransaction, openAdminTransactionReceipt } from "@/services/admin";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { SourceBadge } from "@/components/common/SourceBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";
import { goBackOr } from "@/utils/navigation";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import DonationStatusPill from "../components/DonationStatusPill";
import DownloadExcelDialog from "./DownloadExcelDialog";
import {
  computeAmounts,
  formatDateTime,
  linkParamRows,
  providerReferenceLabel,
  utmRows,
} from "../transactionDetail/format";

function SectionCard({ title, children }) {
  return (
    <Card className="hc-animate-fade-up gap-0 py-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <h2 className="text-sm font-semibold">{title}</h2>
      </CardHeader>
      <CardContent className="px-5 pt-2 pb-5">{children}</CardContent>
    </Card>
  );
}

function Row({ label, value, hint, className = "" }) {
  return (
    <div className={`flex flex-col gap-0.5 py-1.5 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-6 ${className}`}>
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words sm:text-right">
        <span className="block break-words text-foreground">{value ?? "—"}</span>
        {hint ? <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </div>
  );
}

function MetaField({ label, children }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 break-words text-sm text-foreground">{children}</div>
    </div>
  );
}

const TRANSACTION_TYPE_LABELS = {
  one_time: "One-time",
  split_parent: "Recurring plan",
  installment: "Installment",
};

function transactionTypeLabel(value) {
  if (!value) return "—";
  return TRANSACTION_TYPE_LABELS[value] || String(value).replace(/_/g, " ");
}

const TransactionDetailClient = () => {
  const router = useRouter();
  const params = useParams();
  const transactionId = String(params?.transactionId || "");

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [excelOpen, setExcelOpen] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState(false);
  const toast = useToast();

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

  async function handleViewReceipt() {
    if (viewingReceipt) return;
    setViewingReceipt(true);
    try {
      await openAdminTransactionReceipt(transactionId);
    } catch (e) {
      toast.error(e?.message || "Could not open receipt");
    } finally {
      setViewingReceipt(false);
    }
  }

  async function handleCopyId(value, label) {
    try {
      if (!value || !navigator?.clipboard?.writeText) throw new Error("Copy not supported");
      await navigator.clipboard.writeText(String(value));
      toast.success(`${label} copied`);
    } catch {
      toast.error("Copy not supported");
    }
  }

  const currency = detail?.transaction?.currency || "USD";
  const money = (v) => formatCurrency(v, currency);
  const moneyWithCurrency = (v) => `${money(v)} ${currency}`;

  if (loading) {
    return (
      <main className="min-h-full min-w-0 space-y-5 bg-muted/40 p-4 md:p-6">
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="h-24 rounded-xl" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <Skeleton className="h-[480px] rounded-xl" />
          </div>
          <div className="space-y-5">
            <Skeleton className="h-52 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        </div>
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
  const hasAddons = amounts.addonsTotal > 0 || addons.length > 0;
  const lastTouch = utmRows(donation?.utm);
  const firstTouch = utmRows(donation?.firstTouch);
  const linkParams = linkParamRows(donation?.linkParams);
  const showAttribution = lastTouch.length > 0 || firstTouch.length > 0 || linkParams.length > 0;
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

  const paymentTypeText = (() => {
    const type = transaction.transactionType;
    if (type === "split_parent") return "Recurring plan";
    if (type === "installment" || installmentLabel) {
      return installmentLabel ? `Installment ${installmentLabel}` : "Installment";
    }
    if (donation?.paymentMode === "split") return "Recurring";
    return transactionTypeLabel(type);
  })();

  const paymentMethod = detail.paymentMethod || null;
  const paymentMethodBrand = String(paymentMethod?.brand || "").trim();
  const paymentMethodLabel = paymentMethod
    ? [
        paymentMethodBrand
          ? paymentMethodBrand.charAt(0).toUpperCase() + paymentMethodBrand.slice(1)
          : "",
        paymentMethod.last4 ? `•••• ${paymentMethod.last4}` : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  const paymentMethodExpiry =
    paymentMethod?.expMonth && paymentMethod?.expYear
      ? `${String(paymentMethod.expMonth).padStart(2, "0")}/${paymentMethod.expYear}`
      : "";
  const receipt = detail.receipt || null;
  const receiptReference = String(transaction.providerTransactionId || transaction.id || "")
    .replace(/[^A-Za-z0-9._-]/g, "-");
  const receiptTitle = "Your donation receipt";
  const receiptButtonLabel = receipt?.sentAt ? "View receipt" : "Preview receipt";
  const paidAt = transaction.paidAt || null;
  const primaryDate = paidAt || transaction.createdAt;
  const primaryDateLabel = paidAt ? "Paid" : "Created";
  const showCreatedSeparately = Boolean(
    paidAt && transaction.createdAt && formatDateTime(paidAt) !== formatDateTime(transaction.createdAt)
  );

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
          <CardContent className="space-y-3 px-5 py-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div className="space-y-1">
                <div className="text-xs font-medium text-muted-foreground">Transaction details</div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                    {moneyWithCurrency(amounts.total)}
                  </div>
                  <DonationStatusPill status={transaction.status} />
                  {transaction.isMakeUp ? <StatusBadge tone="warning">Make-up payment</StatusBadge> : null}
                  {transaction.reconciled ? <StatusBadge tone="success">Reconciled</StatusBadge> : null}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {donation?.source ? <SourceBadge source={donation.source} /> : null}
                <Button onClick={() => setExcelOpen(true)} className="gap-2">
                  <Download />
                  Download Excel
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-1.5 text-sm">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="text-muted-foreground">Donor</span>
                <span className="truncate text-foreground">{donor?.name || "—"}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">{primaryDateLabel}</span>
                <span className="text-foreground">{formatDateTime(primaryDate)}</span>
              </div>
              {designations.length ? (
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 text-muted-foreground">Designation</span>
                  <span className="break-words text-foreground">
                    {designations.map((d) => (d.code ? `${d.name} (${d.code})` : d.name)).join(", ")}
                  </span>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Payment">
            <div className="space-y-4">
              <div className="rounded-xl bg-muted/60 px-4 py-3">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-6">
                    <span className="text-muted-foreground">
                      {hasAddons ? "Subtotal (gift + add-ons)" : "Subtotal"}
                    </span>
                    <span className="tabular-nums text-foreground">
                      {moneyWithCurrency(amounts.baseAmount + amounts.addonsTotal)}
                    </span>
                  </div>
                  {amounts.tipAmount > 0 ? (
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-muted-foreground">Covered fee (platform tip)</span>
                      <span className="tabular-nums text-foreground">
                        {moneyWithCurrency(amounts.tipAmount)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-6 pt-1">
                    <span className="text-base font-semibold text-foreground">Total</span>
                    <span className="text-base font-semibold tabular-nums text-foreground">
                      {moneyWithCurrency(amounts.total)}
                    </span>
                  </div>
                  {amounts.fees > 0 ? (
                    <div className="flex items-center justify-between gap-6">
                      <span className="text-muted-foreground">Processing fee</span>
                      <span className="tabular-nums text-foreground">
                        {`−${moneyWithCurrency(amounts.fees)}`}
                      </span>
                    </div>
                  ) : null}
                  <div className="mt-1 flex items-center justify-between gap-6 rounded-lg bg-card px-3 py-2">
                    <span className="font-semibold text-foreground">Net amount</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {moneyWithCurrency(amounts.netAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-muted-foreground">Causes &amp; add-ons</div>
                {giftAllocations.length || addons.length ? (
                  <div className="space-y-1">
                    {giftAllocations.map((a, i) => (
                      <div
                        key={`${a?.causeId || "alloc"}-${i}`}
                        className="flex items-center justify-between gap-3 py-1.5 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {a?.fundCode ? (
                            <Badge variant="secondary" className="shrink-0 font-mono text-xs font-normal">
                              {a.fundCode}
                            </Badge>
                          ) : null}
                          <span className="truncate text-foreground">{a?.label || "—"}</span>
                        </div>
                        <span className="shrink-0 tabular-nums text-foreground">
                          {moneyWithCurrency(Number(a?.amount || 0))}
                        </span>
                      </div>
                    ))}
                    {!giftAllocations.length ? (
                      <div className="py-1.5 text-sm text-muted-foreground">
                        No causes recorded on this payment.
                      </div>
                    ) : null}
                    {addons.map((a, i) => (
                      <div
                        key={`${a?.addOnId || "addon"}-${i}`}
                        className="flex items-center justify-between gap-3 py-1.5 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Badge variant="outline" className="shrink-0 text-xs font-normal">
                            Add-on
                          </Badge>
                          <span className="truncate text-foreground">{a?.name || "Add-on"}</span>
                        </div>
                        <span className="shrink-0 tabular-nums text-foreground">
                          {moneyWithCurrency(Number(a?.amount || 0))}
                        </span>
                      </div>
                    ))}
                    {!addons.length ? (
                      <div className="py-1.5 text-sm text-muted-foreground">
                        {transaction.installmentIndex && transaction.installmentIndex > 1
                          ? "Add-ons were charged with the first payment."
                          : "No add-ons on this payment."}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="py-1 text-sm text-muted-foreground">
                    {transaction.installmentIndex && transaction.installmentIndex > 1
                      ? "No causes recorded on this payment. Add-ons were charged with the first payment."
                      : "No causes or add-ons recorded on this payment."}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-muted-foreground">Payment info</div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-x-6 gap-y-4">
                  <MetaField label="Provider">
                    <span className="capitalize">{transaction.provider || "—"}</span>
                  </MetaField>
                  <MetaField label="Payment type">{paymentTypeText}</MetaField>
                  {paymentMethodLabel ? (
                    <MetaField label="Payment method">{paymentMethodLabel}</MetaField>
                  ) : null}
                  {paymentMethodExpiry ? <MetaField label="Expires">{paymentMethodExpiry}</MetaField> : null}
                  {showCreatedSeparately ? (
                    <MetaField label="Created">{formatDateTime(transaction.createdAt)}</MetaField>
                  ) : null}
                  {showDueDate ? <MetaField label="Due date">{formatDateTime(transaction.dueDate)}</MetaField> : null}
                </div>
              </div>

            </div>
          </SectionCard>

          <SectionCard title="Receipt & references">
            <div className="space-y-4">
              {transaction.status === "succeeded" ? (
                <div>
                  <div className="mb-2 text-xs font-medium text-muted-foreground">Receipt email</div>
                  <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                    <div className="min-w-0 flex-1">
                      <div className="break-words text-sm font-medium text-foreground">{receiptTitle}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        {receiptReference ? <span className="font-mono">Ref {receiptReference}</span> : null}
                        {receipt ? (
                          <span>
                            {receipt.sentAt
                              ? `Sent ${formatDateTime(receipt.sentAt)}${receipt.sentTo ? ` · To ${receipt.sentTo}` : ""}`
                              : "No receipt email sent yet"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 shrink-0 px-3 text-xs"
                      onClick={handleViewReceipt}
                      disabled={viewingReceipt}
                    >
                      {viewingReceipt ? "Opening…" : receiptButtonLabel}
                    </Button>
                  </div>
                </div>
              ) : null}

              <div>
                <div className="mb-2 text-xs font-medium text-muted-foreground">Reference IDs</div>
                <div className="space-y-4 rounded-xl bg-muted/30 px-4 py-3">
                  <MetaField label={providerRef.label}>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-start gap-1.5">
                        <span className="break-all font-mono text-xs text-foreground">
                          {transaction.providerTransactionId || "—"}
                        </span>
                        {transaction.providerTransactionId ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="shrink-0 text-muted-foreground"
                            aria-label={`Copy ${providerRef.label}`}
                            onClick={() =>
                              handleCopyId(transaction.providerTransactionId, providerRef.label)
                            }
                          >
                            <Copy />
                          </Button>
                        ) : null}
                      </div>
                      <span className="text-xs text-muted-foreground">{providerRef.hint}</span>
                    </div>
                  </MetaField>
                  <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                    <MetaField label="Transaction ID">
                      <div className="flex items-start gap-1.5">
                        <span className="break-all font-mono text-xs text-muted-foreground">{transaction.id}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="shrink-0 text-muted-foreground"
                          aria-label="Copy Transaction ID"
                          onClick={() => handleCopyId(transaction.id, "Transaction ID")}
                        >
                          <Copy />
                        </Button>
                      </div>
                    </MetaField>
                    {showDonationId ? (
                      <MetaField label="Donation ID">
                        <div className="flex items-start gap-1.5">
                          <span className="break-all font-mono text-xs text-muted-foreground">{donation.id}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="shrink-0 text-muted-foreground"
                            aria-label="Copy Donation ID"
                            onClick={() => handleCopyId(donation.id, "Donation ID")}
                          >
                            <Copy />
                          </Button>
                        </div>
                      </MetaField>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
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
            <Row label="Donor type" value={<span className="capitalize">{donor?.donorType || "—"}</span>} />
            <Row label="Marketing consent" value={donation?.marketingConsent ? "Yes" : "No"} />
          </SectionCard>

          <SectionCard title="Campaign & form">
            <Row
              label="Campaign"
              value={
                campaign?.id ? (
                  <Link
                    href={`/admin/campaigns/${campaign.id}`}
                    className={buttonVariants({ variant: "link", className: "h-auto justify-start whitespace-normal break-words p-0 text-left sm:justify-end sm:text-right" })}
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
                    className={buttonVariants({ variant: "link", className: "h-auto justify-start whitespace-normal break-words p-0 text-left sm:justify-end sm:text-right" })}
                  >
                    {form.name || form.slug || "—"}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            {form?.slug ? <Row label="Form slug" value={form.slug} /> : null}
            {donation?.paymentMode === "split" || donation?.openEnded ? (
              <Row label="Recurring without end date" value={donation?.openEnded ? "Yes" : "No"} />
            ) : null}
          </SectionCard>

          {/* Attribution is only drawn when something was actually recorded. */}
          {showAttribution ? (
            <SectionCard title="Attribution">
              {lastTouch.length ? (
                <div className="mb-4">
                  <div className="text-xs font-medium text-muted-foreground">Last touch</div>
                  <div className="mt-1.5">
                    {lastTouch.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}

              {firstTouch.length ? (
                <div className="mb-4">
                  <div className="text-xs font-medium text-muted-foreground">First touch</div>
                  <div className="mt-1.5">
                    {firstTouch.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}

              {linkParams.length ? (
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Link parameters</div>
                  <div className="mt-1.5">
                    {linkParams.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}
            </SectionCard>
          ) : null}
        </div>
      </div>

      <DownloadExcelDialog open={excelOpen} onClose={() => setExcelOpen(false)} transactionId={transactionId} />
    </main>
  );
};

export default TransactionDetailClient;
