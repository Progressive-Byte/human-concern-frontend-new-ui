"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getAdminTransaction } from "@/services/admin";
import { formatCurrency } from "@/utils/helpers";
import DonationStatusPill from "../components/DonationStatusPill";
import { SourceBadge } from "@/components/common/SourceBadge";
import DownloadExcelDialog from "./DownloadExcelDialog";
import {
  computeAmounts,
  formatDateTime,
  hasAttribution,
  linkParamRows,
  providerReferenceLabel,
  utmRows,
} from "../transactionDetail/format";

function Card({ title, action, children }) {
  return (
    <section className="hc-animate-fade-up rounded-2xl border border-solid border-[#E5E7EB] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#F3F4F6] px-5 py-3.5">
        <h2 className="text-[14px] font-semibold text-[#111827]">{title}</h2>
        {action}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

function Row({ label, value, hint }) {
  return (
    <div className="flex items-start justify-between gap-6 py-1.5 text-[13px]">
      <span className="shrink-0 text-[#6B7280]">{label}</span>
      <span className="min-w-0 text-right">
        <span className="block break-words text-[#111827]">{value ?? "—"}</span>
        {hint ? <span className="mt-0.5 block text-[11px] text-[#9CA3AF]">{hint}</span> : null}
      </span>
    </div>
  );
}

const TransactionDetailClient = () => {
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
      <main className="min-w-0 space-y-4 p-4 md:p-6">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-[#F3F4F6]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#F3F4F6]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#F3F4F6]" />
      </main>
    );
  }

  if (error || !detail) {
    return (
      <main className="min-w-0 p-4 md:p-6">
        <div className="hc-animate-fade-up rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4">
          <p className="text-[14px] font-semibold text-red-700">Transaction not available</p>
          <p className="mt-1 text-[13px] text-red-600">{error || "No transaction with this id."}</p>
          <Link href="/admin/donations" className="mt-3 inline-block text-[13px] font-semibold text-red-700 underline">
            Back to transactions
          </Link>
        </div>
      </main>
    );
  }

  const { transaction, donation, donor, campaign, form, causes } = detail;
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
    <main className="min-w-0 space-y-5 p-4 md:p-6">
      <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <Link href="/admin/donations" className="text-[12px] font-medium text-[#6B7280] hover:text-[#111827]">
            ← Transactions
          </Link>
          <h1 className="mt-1.5 break-all text-[22px] font-semibold leading-tight text-[#111827]">
            Donation from {donor?.name || "donor"}
          </h1>
          <p className="mt-1 break-all text-[12px] text-[#6B7280]">
            {providerRef.label}: <span className="font-mono text-[#111827]">{transaction.providerTransactionId || transaction.id}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <DonationStatusPill status={transaction.status} />
            <SourceBadge source={donation?.source} />
            {transaction.isMakeUp ? (
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-semibold text-[#92400E]">
                Make-up payment
              </span>
            ) : null}
            {transaction.reconciled ? (
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857]">
                Reconciled
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExcelOpen(true)}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors duration-200 hover:bg-red-700"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path d="M12 3v12M7 10l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Download Excel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card title="Payment">
            <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              <Row
                label={providerRef.label}
                value={<span className="font-mono text-[12px]">{transaction.providerTransactionId || "—"}</span>}
                hint={providerRef.hint}
              />
              <Row label="Provider" value={<span className="capitalize">{transaction.provider || "—"}</span>} />
              <Row label="Type" value={(transaction.transactionType || "—").replace("_", " ")} />
              <Row label="Payment mode" value={(donation?.paymentMode || "—").replace("_", " ")} />
              <Row label="Status" value={<span className="capitalize">{transaction.status || "—"}</span>} />
              <Row label="Created" value={formatDateTime(transaction.createdAt)} />
              {installmentLabel ? <Row label="Installment" value={installmentLabel} /> : null}
              {showDueDate ? <Row label="Due date" value={formatDateTime(transaction.dueDate)} /> : null}
              <Row label="Transaction ID" value={<span className="text-[11px] text-[#6B7280]">{transaction.id}</span>} />
              {showDonationId ? (
                <Row label="Donation ID" value={<span className="text-[11px] text-[#6B7280]">{donation.id}</span>} />
              ) : null}
            </div>
          </Card>

          <Card title="Amounts">
            <div className="rounded-xl bg-[#F9FAFB] px-4 py-3">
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
              <div className="my-2 border-t border-[#E5E7EB]" />
              <div className="flex items-center justify-between gap-6 py-1.5">
                <span className="text-[14px] font-bold text-[#111827]">Total charged</span>
                <span className="text-[17px] font-bold tabular-nums text-[#111827]">{money(amounts.total)}</span>
              </div>
            </div>
          </Card>

          <Card title="Cause allocations">
            {giftAllocations.length ? (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                    <th className="pb-2 text-left">Cause code</th>
                    <th className="pb-2 text-left">Cause</th>
                    <th className="pb-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {giftAllocations.map((a, i) => (
                    <tr key={`${a?.causeId || "alloc"}-${i}`} className="border-t border-[#F3F4F6] text-[13px] text-[#111827]">
                      <td className="py-2.5 pr-4 font-semibold">{a?.fundCode || "—"}</td>
                      <td className="py-2.5 pr-4">{a?.label || "—"}</td>
                      <td className="py-2.5 text-right tabular-nums">{money(Number(a?.amount || 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-[13px] text-[#9CA3AF]">No fund allocations recorded on this payment.</p>
            )}
          </Card>

          <Card title="Add-ons">
            {addons.length ? (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                    <th className="pb-2 text-left">Add-on</th>
                    <th className="pb-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {addons.map((a, i) => (
                    <tr key={`${a?.addOnId || "addon"}-${i}`} className="border-t border-[#F3F4F6] text-[13px] text-[#111827]">
                      <td className="py-2.5 pr-4">{a?.name || "Add-on"}</td>
                      <td className="py-2.5 text-right tabular-nums">{money(Number(a?.amount || 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-[13px] text-[#9CA3AF]">
                {transaction.installmentIndex && transaction.installmentIndex > 1
                  ? "Add-ons were charged with the first payment."
                  : "No add-ons on this payment."}
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Donor">
            <Row label="Name" value={donor?.name || "—"} />
            <Row label="Email" value={donor?.email || "—"} />
            {donor?.organization ? <Row label="Organization" value={donor.organization} /> : null}
            <Row label="Type" value={<span className="capitalize">{donor?.donorType || "—"}</span>} />
            <Row label="Marketing consent" value={donation?.marketingConsent ? "Yes" : "No"} />
          </Card>

          <Card title="Campaign & form">
            <Row
              label="Campaign"
              value={
                campaign?.id ? (
                  <Link href={`/admin/campaigns/${campaign.id}`} className="underline decoration-dotted underline-offset-4">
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
                  <Link href={`/admin/forms?q=${encodeURIComponent(form.name || form.slug || "")}`} className="underline decoration-dotted underline-offset-4">
                    {form.name || form.slug || "—"}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            {form?.slug ? <Row label="Form slug" value={form.slug} /> : null}
            <Row label="Open-ended" value={donation?.openEnded ? "Yes" : "No"} />
          </Card>

          {/* Attribution is only drawn when something was actually recorded. */}
          {showAttribution ? (
            <Card title="Attribution">
              {lastTouch.length ? (
                <div className="mb-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Last touch</div>
                  <div className="mt-1.5">
                    {lastTouch.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}

              {firstTouch.length ? (
                <div className="mb-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">First touch</div>
                  <div className="mt-1.5">
                    {firstTouch.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}

              {linkParams.length ? (
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Link parameters</div>
                  <div className="mt-1.5">
                    {linkParams.map((r) => (
                      <Row key={r.key} label={r.label} value={r.value} />
                    ))}
                  </div>
                </div>
              ) : null}
            </Card>
          ) : (
            <Card title="Attribution">
              <p className="text-[13px] text-[#9CA3AF]">No attribution data recorded for this payment.</p>
            </Card>
          )}
        </div>
      </div>

      <DownloadExcelDialog
        open={excelOpen}
        onClose={() => setExcelOpen(false)}
        transactionId={transactionId}
      />
    </main>
  );
};

export default TransactionDetailClient;
