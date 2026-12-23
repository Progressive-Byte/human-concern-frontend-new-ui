"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Clock, CreditCard, DollarSign, Tag, Users } from "lucide-react";
import { formatCurrency } from "@/utils/helpers";
import { goBackOr } from "@/utils/navigation";
import { getAdminFundDetail } from "@/services/admin";
import KpiCard from "@/app/admin/components/KpiCard";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
import DonationStatusPill from "@/app/admin/donations/components/DonationStatusPill";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
  const router = useRouter();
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
  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.pages || pagination?.totalPages || 1);
  const total = Number(pagination?.total || items.length || 0);
  const limit = Number(pagination?.limit || PAGE_LIMIT);
  const shown = Math.min(total || 0, currentPage * limit);

  const amountParts = (() => {
    const rows = Array.isArray(summary?.amountsByCurrency) ? summary.amountsByCurrency : [];
    if (!rows.length) return [fmt(summary?.amount)];
    return rows.map((row) => fmt(row.amount, row.currency));
  })();

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="hc-animate-fade-up">
        <div>
          <button
            type="button"
            onClick={() => goBackOr(router, "/admin/fund-breakdown")}
            className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2 gap-1 px-2" })}
          >
            <ChevronLeft />
            Fund Breakdown
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Fund {fundCode || "Unassigned"}
          </h1>
          {currency ? <Badge variant="outline">{currency}</Badge> : null}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Payments received for this fund code
          {from || to ? ` · ${from || "start"} → ${to || "today"}` : ""}
        </p>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading && !summary ? (
        <section className="hc-kpi-grid">
          <Skeleton className="h-[82px] rounded-xl" />
          <Skeleton className="h-[82px] rounded-xl" />
          <Skeleton className="h-[82px] rounded-xl" />
          <Skeleton className="h-[82px] rounded-xl" />
          <Skeleton className="h-[82px] rounded-xl" />
        </section>
      ) : (
        <section className="hc-kpi-grid">
          <KpiCard label="Amount" value={amountParts} icon={<DollarSign className="size-5" />} iconPosition="left" />
          <KpiCard label="Payments" value={Number(summary?.payments || 0)} icon={<CreditCard className="size-5" />} iconPosition="left" />
          <KpiCard label="Donations" value={Number(summary?.donationCount || 0)} icon={<Tag className="size-5" />} iconPosition="left" />
          <KpiCard label="Unique Donors" value={Number(summary?.uniqueDonors || 0)} icon={<Users className="size-5" />} iconPosition="left" />
          <KpiCard label="Last payment" value={formatDay(summary?.lastPaymentAt)} icon={<Clock className="size-5" />} iconPosition="left" />
        </section>
      )}

      <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0">
        <div className="px-5 py-4">
          <h2 className="text-lg font-semibold text-foreground">Payments</h2>
        </div>
        <div className="border-t" />

        {loading && items.length === 0 ? (
          <div className="space-y-2 p-5">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : items.length === 0 ? (
          <Empty className="border-0 py-10">
            <EmptyDescription>No payments for this fund in the selected filters.</EmptyDescription>
          </Empty>
        ) : (
          <div className="w-full overflow-x-auto overflow-y-hidden">
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Date</TableHead>
                  <TableHead className={tableHeadClass}>Donor</TableHead>
                  <TableHead className={tableHeadClass}>Campaign / Form</TableHead>
                  <TableHead className={tableHeadRightClass}>Amount</TableHead>
                  <TableHead className={tableHeadClass}>Payment</TableHead>
                  <TableHead className={tableHeadClass}>Status</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {items.map((row, idx) => {
                  const campaignForm = [row?.campaignName, row?.formName].filter(Boolean).join(" · ");
                  return (
                    <TableRow key={`${row?.transactionId || idx}`} className="hover:bg-muted/50">
                      <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatDay(row?.paidAt)}</TableCell>
                      <TableCell className="h-14 whitespace-normal px-4 py-0">{row?.donorName || "—"}</TableCell>
                      <TableCell className="h-14 whitespace-normal px-4 py-0">
                        <div>{campaignForm || "—"}</div>
                        {row?.lineLabel ? <div className="text-xs text-muted-foreground">{row.lineLabel}</div> : null}
                      </TableCell>
                      <TableCell className="h-14 px-4 py-0 text-right font-semibold">{fmt(row?.amount, row?.currency)}</TableCell>
                      <TableCell className="h-14 px-4 py-0">
                        {row?.transactionId ? (
                          <Link
                            href={`/admin/donations/${encodeURIComponent(row.transactionId)}`}
                            className={buttonVariants({ variant: "link", className: "h-auto p-0 font-mono text-xs" })}
                          >
                            {row?.providerTransactionId || row.transactionId.slice(-8)}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="h-14 px-4 py-0">
                        <DonationStatusPill status={row?.status} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        <AdminTablePagination
          page={currentPage}
          totalPages={totalPages}
          hasPrev={pagination?.hasPrev}
          hasNext={pagination?.hasNext}
          onPrev={() => setPage(String(Math.max(1, currentPage - 1)))}
          onNext={() => setPage(String(Math.min(totalPages, currentPage + 1)))}
          summary={
            <>
              Showing <span className="font-medium text-foreground">{shown}</span> of{" "}
              <span className="font-medium text-foreground">{total || shown}</span> payments
            </>
          }
        />
      </Card>
    </main>
  );
};

export default FundDetailClient;
