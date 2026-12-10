import Link from "next/link";
import { formatCurrency } from "@/utils/helpers";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ProgressBar from "@/app/admin/components/ProgressBar";
import StatusPill from "./StatusPill";
import CampaignsPagination from "./CampaignsPagination";
import CampaignRowActions from "./CampaignRowActions";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function SkeletonRows() {
  return (
    <div className="space-y-3 px-5 py-4">
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
    </div>
  );
}

const CampaignsTable = ({
  items,
  currency = "USD",
  loading,
  pagination,
  onPrevPage,
  onNextPage,
  onEdit,
  onRefresh,
}) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Campaigns</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No campaigns found</div>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[1250px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Campaign</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead>Form Goal</TableHead>
                <TableHead>Raised</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Donors</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => {
                const percent = item?.progressPercent;
                const showPercent = percent === null || percent === undefined ? null : Number(percent);
                const publishedAt = item?.publishedAt;
                // Each campaign is formatted in its own currency; one CAD campaign must not relabel USD ones.
                const rowCurrency = String(item?.currency || currency || "USD");

                return (
                  <TableRow key={item?.id || item?.slug || item?.name}>
                    <TableCell className="px-5 py-4 align-top">
                      <Link
                        href={`/admin/campaigns/${item?.id}`}
                        className={buttonVariants({ variant: "link", className: "h-auto justify-start p-0 font-medium" })}
                      >
                        {item?.name || "—"}
                      </Link>
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusPill status={item?.status} />
                        {item?.ended ? <Badge variant="outline" className="border-border bg-muted text-muted-foreground">Ended</Badge> : null}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      {item?.goalAmount === null || item?.goalAmount === undefined || Number(item.goalAmount) <= 0 ? (
                        <span className="text-muted-foreground">No target set</span>
                      ) : (
                        formatCurrency(item.goalAmount, rowCurrency)
                      )}
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      {item?.formGoal === null || item?.formGoal === undefined || Number(item.formGoal) <= 0 ? (
                        <span className="text-muted-foreground">No target set</span>
                      ) : (
                        formatCurrency(item.formGoal, rowCurrency)
                      )}
                    </TableCell>

                    <TableCell className="py-4 align-top">{formatCurrency(item?.raisedAmount || 0, rowCurrency)}</TableCell>

                    <TableCell className="py-4 align-top">
                      {showPercent === null || Number.isNaN(showPercent) ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="w-[140px]">
                            <ProgressBar value={showPercent} />
                          </div>
                          <div className="text-xs font-semibold text-foreground">{showPercent}%</div>
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="py-4 align-top">{Number(item?.donorsCount || 0).toLocaleString()}</TableCell>
                    <TableCell className="py-4 align-top">{formatDateTime(publishedAt)}</TableCell>

                    <TableCell className="py-4 pr-5 align-top text-right">
                      <CampaignRowActions item={item} onEdit={onEdit} onRefresh={onRefresh} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination ? (
        <CampaignsPagination pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
      ) : null}
    </Card>
  );
}
export default CampaignsTable;
