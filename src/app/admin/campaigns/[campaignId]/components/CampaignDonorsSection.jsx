"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatCurrency } from "@/utils/helpers";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/**
 * Campaign donors. The API only includes this list for admins who can read donors, so an
 * empty list can mean either "no donations" or "no permission".
 */
const CampaignDonorsSection = ({ data, loading }) => {
  const currency = data?.currency || "USD";
  const donors = Array.isArray(data?.donors) ? data.donors : [];
  const campaignId = String(data?.campaign?.id || "").trim();
  const manageDonorsHref = campaignId
    ? `/admin/donors?campaignId=${encodeURIComponent(campaignId)}`
    : "/admin/donors";

  return (
    <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0 ring-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-5 pt-4 pb-1">
        <div className="space-y-1">
          <CardTitle className="text-base">Donors</CardTitle>
          <CardDescription className="text-xs">Top donors for this campaign.</CardDescription>
        </div>
        <Link
          href={manageDonorsHref}
          className={buttonVariants({ variant: "secondary", size: "sm", className: "h-8 shrink-0" })}
        >
          Manage donors
        </Link>
      </CardHeader>

      {loading ? (
        <div className="space-y-3 px-5 py-4">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ) : donors.length === 0 ? (
        <Empty className="border-0 px-5 py-8">
          <EmptyTitle>No donors to show yet.</EmptyTitle>
        </Empty>
      ) : (
        <CardContent className="p-0">
          <div className="divide-y divide-border sm:hidden">
            {donors.map((d) => (
              <div key={d.donorKey} className="space-y-2 px-5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {d.donorKey ? (
                      <Link
                        href={`/admin/donors/${encodeURIComponent(d.donorKey)}`}
                        className="inline-flex items-start gap-1 break-words font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-2"
                      >
                        <span>{d.name || "—"}</span>
                        <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="font-medium text-foreground">{d.name || "—"}</span>
                    )}
                    {d.email ? (
                      <div className="mt-0.5 truncate text-xs text-muted-foreground" title={d.email}>{d.email}</div>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right font-semibold tabular-nums text-foreground">
                    {formatCurrency(d.committed, currency)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span>{Number(d.donations || 0).toLocaleString()} donations</span>
                  <span aria-hidden="true">·</span>
                  <span>Last {formatDate(d.lastDonationAt)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block">
            <Table containerClassName="hc-table-scroll" className="min-w-[600px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={tableHeadClass}>Donor</TableHead>
                <TableHead className={tableHeadClass}>Email</TableHead>
                <TableHead className={tableHeadRightClass}>Donations</TableHead>
                <TableHead className={tableHeadRightClass}>Total Given</TableHead>
                <TableHead className={tableHeadClass}>Last donation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {donors.map((d) => (
                <TableRow key={d.donorKey} className="hover:bg-muted/50">
                  <TableCell className="h-11 px-4 py-0 font-medium">
                    {d.donorKey ? (
                      <Link
                        href={`/admin/donors/${encodeURIComponent(d.donorKey)}`}
                        className="hover:underline"
                      >
                        {d.name || "—"}
                      </Link>
                    ) : (
                      d.name || "—"
                    )}
                  </TableCell>
                  <TableCell className="h-11 px-4 py-0 text-muted-foreground">{d.email || "—"}</TableCell>
                  <TableCell className="h-11 px-4 py-0 text-right tabular-nums">{Number(d.donations || 0).toLocaleString()}</TableCell>
                  <TableCell className="h-11 px-4 py-0 text-right font-semibold tabular-nums">{formatCurrency(d.committed, currency)}</TableCell>
                  <TableCell className="h-11 px-4 py-0 text-muted-foreground">{formatDate(d.lastDonationAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default CampaignDonorsSection;
