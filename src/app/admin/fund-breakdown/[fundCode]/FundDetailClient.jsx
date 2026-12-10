"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertIcon } from "@/components/common/SvgIcon";
import { formatCurrency } from "@/utils/helpers";
import { getAdminFundDetail } from "@/services/admin";
import KpiCard from "@/app/admin/components/KpiCard";
import DonationStatusPill from "@/app/admin/donations/components/DonationStatusPill";
import FundBreakdownPagination from "../components/FundBreakdownPagination";

const PAGE_LIMIT = "20";

function unwrap(res) {
  if (res?.data?.data && typeof res.data.data === "object" && !Array.isArray(res.data.data)) return res.data.data;
  if (res?.data && typeof res.data === "object" && !Array.isArray(res.data)) return res.data;
  return res || {};
}

function metaOf(res) {
  return (
    res?.meta?.pagination ||
    res?.data?.meta?.pagination ||
    res?.pagination ||
    res?.data?.pagination ||
    null
  );
}

function formatDay(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function initialFundCode(param) {
  const raw = Array.isArray(param) ? param[0] : param;
  const decoded = (() => {
    try {
      return decodeURIComponent(String(raw || ""));
    } catch {
      return String(raw || "");
    }
  })();
  return decoded.toLowerCase() === "unassigned" ? "" : decoded;
}

const FundDetailClient = () => {
  const params = useParams();
  const searchParams = useSearchParams();
  const fundCode = initialFundCode(params?.fundCode);
  // No currency in the URL means "all currencies" — the fund shows its money per currency.
  const currency = (searchParams.get("currency") || "").toUpperCase();
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const campaignIds = searchParams.get("campaignIds") || "";
  const formIds = searchParams.get("formIds") || "";

  const [page, setPage] = useState("1");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminFundDetail(fundCode, {
          page,
          limit: PAGE_LIMIT,
          currency,
          from,
          to,
          campaignIds: campaignIds ? campaignIds.split(",").filter(Boolean) : [],
          formIds: formIds ? formIds.split(",").filter(Boolean) : [],
        });
        if (!alive) return;
        const payload = unwrap(res);
        setSummary(payload?.summary || null);
        setItems(Array.isArray(payload?.items) ? payload.items : []);
        setPagination(metaOf(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load this fund.");
        setSummary(null);
        setItems([]);
        setPagination(null);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [fundCode, currency, from, to, campaignIds, formIds, page]);

  const fmt = (value, curr) => formatCurrency(Number(value || 0), String(curr || currency || "USD"));
  const backHref = "/admin/fund-breakdown";
  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.pages || pagination?.totalPages || 1);

  const amountParts = (() => {
    const rows = Array.isArray(summary?.amountsByCurrency) ? summary.amountsByCurrency : [];
    if (!rows.length) return [fmt(summary?.amount)];
    return rows.map((row) => fmt(row.amount, row.currency));
  })();

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="hc-animate-fade-up">
        <Link href={backHref} className="text-[12px] font-medium text-[#6B7280] hover:text-[#111827]">
          ← Fund Breakdown
        </Link>
        <div className="mt-1.5 flex flex-wrap items-center gap-3">
          <h1 className="text-[24px] font-semibold leading-tight text-[#111827]">
            Fund {fundCode || "Unassigned"}
          </h1>
          {currency ? (
            <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[12px] font-semibold text-[#111827]">
              {currency}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-[13px] text-[#6B7280]">
          Payments received for this cause code
          {from || to ? ` · ${from || "start"} → ${to || "today"}` : ""}
        </p>
      </div>

      {error ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3">
          <AlertIcon size={16} />
          <div className="text-sm text-red-600">{error}</div>
        </div>
      ) : null}

      <section className="hc-kpi-grid">
        <KpiCard label="Amount" value={loading ? "…" : amountParts} icon={<DollarIcon />} iconPosition="left" />
        <KpiCard label="Payments" value={loading ? "…" : Number(summary?.payments || 0)} icon={<CardIcon />} iconPosition="left" />
        <KpiCard label="Donations" value={loading ? "…" : Number(summary?.donationCount || 0)} icon={<TagIcon />} iconPosition="left" />
        <KpiCard label="Donors" value={loading ? "…" : Number(summary?.uniqueDonors || 0)} icon={<UsersIcon />} iconPosition="left" />
        <KpiCard label="Last payment" value={loading ? "…" : formatDay(summary?.lastPaymentAt)} icon={<ClockIcon />} iconPosition="left" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-solid border-[#E5E7EB] bg-white">
        <div className="px-5 py-4 text-[18px] font-semibold text-[#111827]">Payments</div>
        <div className="border-t border-[#F3F4F6]" />

        <div className="hc-table-scroll">
          <table className="w-full min-w-[820px] border-collapse text-[13px] text-[#111827]">
            <thead>
              <tr className="text-left text-[12px] font-medium text-[#6B7280]">
                <th className="px-5 py-3">Date</th>
                <th className="py-3 pr-4">Donor</th>
                <th className="py-3 pr-4">Campaign / Form</th>
                <th className="py-3 pr-4 text-right">Amount</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-5">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#6B7280]">Loading…</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#6B7280]">
                    No payments for this fund in the selected filters.
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => {
                  const campaignForm = [row?.campaignName, row?.formName].filter(Boolean).join(" · ");
                  return (
                    <tr key={`${row?.transactionId || idx}`} className="border-t border-[#F3F4F6] hover:bg-[#F9FAFB]">
                      <td className="px-5 py-4 align-top text-[#6B7280]">{formatDay(row?.paidAt)}</td>
                      <td className="py-4 pr-4 align-top">{row?.donorName || "—"}</td>
                      <td className="py-4 pr-4 align-top">
                        <div>{campaignForm || "—"}</div>
                        {row?.lineLabel ? <div className="text-[12px] text-[#6B7280]">{row.lineLabel}</div> : null}
                      </td>
                      <td className="py-4 pr-4 align-top text-right font-semibold">{fmt(row?.amount, row?.currency)}</td>
                      <td className="py-4 pr-4 align-top">
                        {row?.transactionId ? (
                          <Link
                            href={`/admin/donations/${encodeURIComponent(row.transactionId)}`}
                            className="font-mono text-[12px] text-[#111827] underline decoration-[#E5E7EB] underline-offset-2 hover:decoration-[#111827]"
                          >
                            {row?.providerTransactionId || row.transactionId.slice(-8)}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-4 pr-5 align-top">
                        <DonationStatusPill status={row?.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <FundBreakdownPagination
          pagination={pagination}
          noun="payments"
          onPrev={() => setPage(String(Math.max(1, currentPage - 1)))}
          onNext={() => setPage(String(Math.min(totalPages, currentPage + 1)))}
        />
      </section>
    </main>
  );
};

function TagIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M20 13l-7 7-11-11V2h7L20 13z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M7.5 7.5h.01" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M4 7h16v10H4V7z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M4 10h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function DollarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M12 1v22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7H14a3.5 3.5 0 0 1 0 7H6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M12 20a8 8 0 1 0-8-8 8 8 0 0 0 8 8z" stroke="currentColor" strokeWidth="2" />
      <path d="M12 8v4l2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default FundDetailClient;
