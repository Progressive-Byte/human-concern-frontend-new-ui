"use client";

import Link from "next/link";
import { formatCurrency } from "@/utils/helpers";
import { tableHeadClass } from "@/app/admin/components/AdminTableParts";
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
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Donors</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Top donors for this campaign. Requires the <code>donors.read</code> permission.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ) : donors.length === 0 ? (
        <Empty className="px-5 py-8">
          <EmptyTitle>No donor list available (no donations yet, or you lack the donors permission).</EmptyTitle>
        </Empty>
      ) : (
        <div className="w-full overflow-x-auto overflow-y-hidden">
          <Table className="min-w-[680px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={tableHeadClass}>Donor</TableHead>
                <TableHead className={tableHeadClass}>Email</TableHead>
                <TableHead className={tableHeadClass}>Donations</TableHead>
                <TableHead className={tableHeadClass}>Committed</TableHead>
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
                  <TableCell className="h-11 px-4 py-0">{Number(d.donations || 0).toLocaleString()}</TableCell>
                  <TableCell className="h-11 px-4 py-0 font-semibold">{formatCurrency(d.committed, currency)}</TableCell>
                  <TableCell className="h-11 px-4 py-0 text-muted-foreground">{formatDate(d.lastDonationAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
};

export default CampaignDonorsSection;
