"use client";

import { useEffect, useState } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  ChevronsUpDown,
  Clock,
  Copy,
  CreditCard,
  Tag,
  Users,
  X,
} from "lucide-react";
import { formatCurrency } from "@/utils/helpers";
import { getAdminFundDetail } from "@/services/admin";
import KpiCard from "@/app/admin/components/KpiCard";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
import DonationStatusPill from "@/app/admin/donations/components/DonationStatusPill";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PAGE_LIMIT = "20";
const DEFAULT_SORT = "date";
const DEFAULT_ORDER = "desc";
const FILTER_KEYS = ["from", "to", "campaignIds", "formIds", "currency"];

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

function SortableHead({ label, field, align = "left", sort, order, onSort }) {
  const active = sort === field;
  const Icon = active ? (order === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;
  const ariaSort = active ? (order === "asc" ? "ascending" : "descending") : "none";

  return (
    <TableHead
      aria-sort={ariaSort}
      className={align === "right" ? "h-11 px-0 text-right" : "h-11 px-0"}
    >
      <button
        type="button"
        onClick={() => onSort?.(field)}
        className={`flex h-11 w-full items-center gap-1 px-4 text-xs font-semibold text-foreground transition-colors hover:text-foreground/80 ${
          align === "right" ? "justify-end" : "justify-start"
        }`}
      >
        <span>{label}</span>
        <Icon className={`size-3.5 ${active ? "text-foreground" : "text-muted-foreground"}`} />
      </button>
    </TableHead>
  );
}

function TransactionLink({ row }) {
  const [copied, setCopied] = useState(false);
  const fullId = String(row?.providerTransactionId || row?.transactionId || "");
  if (!row?.transactionId) return "—";

  const shortLabel = row?.providerTransactionId || row.transactionId.slice(-8);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="flex items-center gap-1.5">
      <TooltipProvider delay={100}>
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href={`/admin/donations/${encodeURIComponent(row.transactionId)}`}
                className={buttonVariants({
                  variant: "link",
                  className: "inline-block h-auto max-w-[150px] truncate p-0 font-mono text-xs",
                })}
              >
                {shortLabel}
              </Link>
            }
          />
          <TooltipContent>{fullId}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy transaction ID"
        className="inline-flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}

const FundDetailClient = () => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const searchParams = useSearchParams();
  const fundCode = initialFundCode(params?.fundCode);
  const currency = (searchParams.get("currency") || "").toUpperCase();
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const campaignIds = searchParams.get("campaignIds") || "";
  const formIds = searchParams.get("formIds") || "";
  const page = searchParams.get("page") || "1";
  const rawLimit = Number(searchParams.get("limit") || PAGE_LIMIT);
  const pageLimit = [10, 15, 20, 50].includes(rawLimit) ? rawLimit : 20;
  const sort = searchParams.get("sort") === "amount" ? "amount" : DEFAULT_SORT;
  const order = searchParams.get("order") === "asc" ? "asc" : DEFAULT_ORDER;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminFundDetail(fundCode, {
          page,
          limit: String(pageLimit),
          sort,
          order,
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
  }, [fundCode, currency, from, to, campaignIds, formIds, page, pageLimit, sort, order, refreshKey]);

  const replaceParams = (mutate, { resetPage = true } = {}) => {
    const sp = new URLSearchParams(searchParams.toString());
    mutate(sp);
    if (resetPage) sp.delete("page");
    const qs = sp.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  const clearFilters = () => {
    replaceParams((sp) => {
      FILTER_KEYS.forEach((key) => sp.delete(key));
    });
  };

  const removeFilter = (keys) => {
    replaceParams((sp) => {
      keys.forEach((key) => sp.delete(key));
    });
  };

  const toggleSort = (field) => {
    replaceParams((sp) => {
      const nextOrder = sort === field ? (order === "asc" ? "desc" : "asc") : "desc";
      if (field === DEFAULT_SORT && nextOrder === DEFAULT_ORDER) {
        sp.delete("sort");
        sp.delete("order");
      } else {
        sp.set("sort", field);
        sp.set("order", nextOrder);
      }
    });
  };

  const setPage = (nextPage) => {
    replaceParams(
      (sp) => {
        if (String(nextPage) === "1") sp.delete("page");
        else sp.set("page", String(nextPage));
      },
      { resetPage: false }
    );
  };

  const setPageSize = (nextLimit) => {
    const size = Number(nextLimit || pageLimit);
    replaceParams((sp) => {
      if (size === 20) sp.delete("limit");
      else sp.set("limit", String(size));
    });
  };

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    const sp = new URLSearchParams();
    FILTER_KEYS.forEach((key) => {
      const value = searchParams.get(key);
      if (value) sp.set(key, value);
    });
    sp.set("tab", "fund-breakdown");
    const qs = sp.toString();
    router.push(`/admin/fund-breakdown${qs ? `?${qs}` : ""}`);
  };

  const fmt = (value, curr) => formatCurrency(Number(value || 0), String(curr || currency || "USD"));
  const currentPage = Number(pagination?.page || page || 1);
  const totalPages = Number(pagination?.pages || pagination?.totalPages || 1);
  const total = Number(pagination?.total || items.length || 0);
  const limit = Number(pagination?.limit || pageLimit);

  const amountParts = (() => {
    if (!summary) return [];
    const rows = Array.isArray(summary.amountsByCurrency) ? summary.amountsByCurrency : [];
    if (!rows.length) return [fmt(summary.amount)];
    return rows.map((row) => fmt(row.amount, row.currency));
  })();

  const campaignCount = campaignIds ? campaignIds.split(",").filter(Boolean).length : 0;
  const formCount = formIds ? formIds.split(",").filter(Boolean).length : 0;
  const hasActiveFilters = Boolean(from || to || currency || campaignCount || formCount);
  const rangeLabel =
    from || to
      ? `${from ? formatDay(from) : "Start"} – ${to ? formatDay(to) : "Today"}`
      : "";

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="hc-animate-fade-up flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div>
            <button
              type="button"
              onClick={goBack}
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
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Payments allocated to this fund
            {rangeLabel ? ` · ${rangeLabel}` : ""}
          </p>

          {hasActiveFilters ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {from || to ? (
                <Badge variant="secondary" className="gap-1 pr-1">
                  <span>{rangeLabel}</span>
                  <button
                    type="button"
                    aria-label="Remove date filter"
                    onClick={() => removeFilter(["from", "to"])}
                    className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ) : null}
              {currency ? (
                <Badge variant="secondary" className="gap-1 pr-1">
                  <span>{currency}</span>
                  <button
                    type="button"
                    aria-label="Remove currency filter"
                    onClick={() => removeFilter(["currency"])}
                    className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ) : null}
              {campaignCount ? (
                <Badge variant="secondary" className="gap-1 pr-1">
                  <span>Campaigns: {campaignCount} selected</span>
                  <button
                    type="button"
                    aria-label="Remove campaign filter"
                    onClick={() => removeFilter(["campaignIds"])}
                    className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ) : null}
              {formCount ? (
                <Badge variant="secondary" className="gap-1 pr-1">
                  <span>Forms: {formCount} selected</span>
                  <button
                    type="button"
                    aria-label="Remove form filter"
                    onClick={() => removeFilter(["formIds"])}
                    className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ) : null}
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : null}
        </div>

        <div className="w-full min-w-[220px] shrink-0 rounded-xl bg-muted/40 px-5 py-4 md:w-auto">
          <p className="text-xs text-muted-foreground">Total Received</p>
          {loading && !summary ? (
            <Skeleton className="mt-2 h-8 w-32 rounded-md" />
          ) : (
            <div className="mt-1.5 flex flex-col gap-0.5">
              {(amountParts.length ? amountParts : ["—"]).map((part, index) => (
                <span key={`${part}-${index}`} className="text-2xl font-semibold leading-tight tabular-nums text-foreground">
                  {part}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRefreshKey((value) => value + 1)}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-3">
        {loading && !summary ? (
          <section className="hc-kpi-grid">
            <Skeleton className="h-[82px] rounded-xl" />
            <Skeleton className="h-[82px] rounded-xl" />
            <Skeleton className="h-[82px] rounded-xl" />
            <Skeleton className="h-[82px] rounded-xl" />
          </section>
        ) : (
          <section className="hc-kpi-grid">
            <KpiCard label="Payments" value={Number(summary?.payments || 0)} icon={<CreditCard className="size-5" />} iconPosition="left" />
            <KpiCard label="Donations" value={Number(summary?.donationCount || 0)} icon={<Tag className="size-5" />} iconPosition="left" />
            <KpiCard label="Unique Donors" value={Number(summary?.uniqueDonors || 0)} icon={<Users className="size-5" />} iconPosition="left" />
            <KpiCard label="Last Payment" value={formatDay(summary?.lastPaymentAt)} icon={<Clock className="size-5" />} iconPosition="left" />
          </section>
        )}
        <p className="text-xs text-muted-foreground">
          Payments count successful payment records. Donations count donation records. Unique donors count distinct donors.
        </p>
      </div>

      <section className="hc-animate-fade-up space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Payments</h2>

        {loading && items.length === 0 ? (
          <div className="space-y-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : items.length === 0 ? (
          <Empty className="border-0 py-10">
            <EmptyDescription>
              {hasActiveFilters
                ? "No payments match these filters."
                : "No payments recorded for this fund yet."}
            </EmptyDescription>
            {hasActiveFilters ? (
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </Empty>
        ) : (
          <div
            className={`relative w-full overflow-x-auto overflow-y-hidden ${
              loading ? "pointer-events-none opacity-50" : ""
            }`}
          >
            {loading ? (
              <div className="absolute inset-0 z-10 flex items-start justify-center pt-16 text-xs font-medium text-muted-foreground">
                Loading…
              </div>
            ) : null}
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <SortableHead label="Date" field="date" sort={sort} order={order} onSort={toggleSort} />
                  <TableHead className={tableHeadClass}>Donor</TableHead>
                  <TableHead className={tableHeadClass}>Campaign / Form</TableHead>
                  <SortableHead label="Amount" field="amount" align="right" sort={sort} order={order} onSort={toggleSort} />
                  <TableHead className={tableHeadClass}>Transaction</TableHead>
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
                      <TableCell className="h-14 px-4 py-0 text-right font-semibold tabular-nums">
                        {fmt(row?.amount, row?.currency)}
                      </TableCell>
                      <TableCell className="h-14 px-4 py-0">
                        <TransactionLink row={row} />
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

        {total > 0 ? (
          <AdminTablePagination
            page={currentPage}
            totalPages={totalPages}
            hasPrev={pagination?.hasPrev}
            hasNext={pagination?.hasNext}
            onPrev={() => setPage(Math.max(1, currentPage - 1))}
            onNext={() => setPage(Math.min(totalPages, currentPage + 1))}
            onPageChange={setPage}
            pageSize={limit}
            onPageSizeChange={setPageSize}
            disabled={loading}
            summary={<PaginationSummary page={currentPage} limit={limit} total={total} label="payments" />}
          />
        ) : null}
      </section>
    </main>
  );
};

export default FundDetailClient;
