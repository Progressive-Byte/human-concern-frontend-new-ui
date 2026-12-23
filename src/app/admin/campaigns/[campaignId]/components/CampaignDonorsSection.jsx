"use client";

import Link from "next/link";
import { formatCurrency } from "@/utils/helpers";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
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

  return (
    <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-base">Donors</CardTitle>
        <CardDescription className="text-xs">
          Top donors for this campaign.
        </CardDescription>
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
        <div className="w-full overflow-x-auto overflow-y-hidden">
          <Table className="min-w-[680px]">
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
