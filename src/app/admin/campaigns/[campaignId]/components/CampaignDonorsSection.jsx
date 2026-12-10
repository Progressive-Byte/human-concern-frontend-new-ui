"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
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

      <Card className="gap-0 overflow-hidden p-0">
        {loading ? (
          <div className="space-y-3 px-5 py-4">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : donors.length === 0 ? (
          <Empty className="px-5 py-8">
            <EmptyTitle>No donor list available (no donations yet, or you lack the donors permission).</EmptyTitle>
          </Empty>
        ) : (
          <div className="hc-table-scroll">
            <Table containerClassName="overflow-visible" className="min-w-[680px]">
              <TableHeader>
                <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                  <TableHead className="px-5">Donor</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Donations</TableHead>
                  <TableHead>Committed</TableHead>
                  <TableHead className="pr-5">Last donation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donors.map((d) => (
                  <TableRow key={d.donorKey}>
                    <TableCell className="px-5 py-3 font-semibold">{d.name || "—"}</TableCell>
                    <TableCell className="py-3 text-muted-foreground">{d.email || "—"}</TableCell>
                    <TableCell className="py-3">{Number(d.donations || 0).toLocaleString()}</TableCell>
                    <TableCell className="py-3 font-semibold">{formatCurrency(d.committed, currency)}</TableCell>
                    <TableCell className="py-3 pr-5 text-muted-foreground">{formatDate(d.lastDonationAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </section>
  );
};

export default CampaignDonorsSection;
