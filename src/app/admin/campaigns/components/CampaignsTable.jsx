import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import Link from "next/link";
import { formatCurrency } from "@/utils/helpers";
import { Badge } from "@/components/ui/badge";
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

const TABLE_COLUMNS = [
  { key: "campaign", label: "Campaign", index: 1, fixed: true },
  { key: "status", label: "Status", index: 2 },
  { key: "goal", label: "Goal", index: 3 },
  { key: "formGoal", label: "Form Goal", index: 4 },
  { key: "raised", label: "Raised", index: 5 },
  { key: "progress", label: "Progress", index: 6 },
  { key: "donors", label: "Donors", index: 7 },
  { key: "published", label: "Published", index: 8 },
  { key: "actions", label: "Actions", index: 9, fixed: true }
];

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
    <div className="space-y-4">
      <TableColumnPicker tableKey="campaigns" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("campaigns")} min-w-[900px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 w-[260px] max-w-[260px] px-4 text-xs font-semibold text-foreground">
              Campaign
            </TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Status</TableHead>
            <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Goal</TableHead>
            <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Form Goal</TableHead>
            <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Raised</TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Progress</TableHead>
            <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Donors</TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Published</TableHead>
            <TableHead className="relative sticky right-0 z-20 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            [0, 1, 2, 3].map((row) => (
              <TableRow key={row} className="hover:bg-transparent">
                <TableCell colSpan={9} className="h-11 px-4 py-2">
                  <Skeleton className="h-6 w-full rounded-md" />
                </TableCell>
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={9} className="h-[260px] px-4 py-0 text-center">
                <div className="flex flex-col items-center justify-center">
                  <p className="text-base font-semibold text-foreground">No campaigns found</p>
                  <p className="mt-1 text-sm text-muted-foreground">No campaigns match these filters.</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((item) => {
              const percent = item?.progressPercent;
              const showPercent = percent === null || percent === undefined ? null : Number(percent);
              const publishedAt = item?.publishedAt;
              // Each campaign is formatted in its own currency; one CAD campaign must not relabel USD ones.
              const rowCurrency = String(item?.currency || currency || "USD");

              return (
                <TableRow key={item?.id || item?.slug || item?.name} className="group hover:bg-muted/50">
                  <TableCell className="h-11 w-[260px] max-w-[260px] px-4 py-0">
                    <Link
                      href={`/admin/campaigns/${item?.id}`}
                      title={item?.name || ""}
                      className="block truncate text-sm font-normal text-foreground hover:underline"
                    >
                      {item?.name || "—"}
                    </Link>
                  </TableCell>

                  <TableCell className="h-11 px-4 py-0">
                    <div className="flex items-center gap-1.5">
                      <StatusPill status={item?.status} />
                      {item?.ended ? (
                        <Badge variant="outline" className="border-border bg-muted text-muted-foreground">
                          Ended
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="h-11 px-4 py-0 text-right">
                    {item?.goalAmount === null || item?.goalAmount === undefined || Number(item.goalAmount) <= 0 ? (
                      <span className="text-muted-foreground">No target set</span>
                    ) : (
                      formatCurrency(item.goalAmount, rowCurrency)
                    )}
                  </TableCell>

                  <TableCell className="h-11 px-4 py-0 text-right">
                    {item?.formGoal === null || item?.formGoal === undefined || Number(item.formGoal) <= 0 ? (
                      <span className="text-muted-foreground">No target set</span>
                    ) : (
                      formatCurrency(item.formGoal, rowCurrency)
                    )}
                  </TableCell>

                  <TableCell className="h-11 px-4 py-0 text-right">
                    {formatCurrency(item?.raisedAmount || 0, rowCurrency)}
                  </TableCell>

                  <TableCell className="h-11 px-4 py-0">
                    {showPercent === null || Number.isNaN(showPercent) ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="w-[120px]">
                          <ProgressBar value={showPercent} />
                        </div>
                        <div className="text-xs font-semibold text-foreground">{showPercent}%</div>
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="h-11 px-4 py-0 text-right">
                    {Number(item?.donorsCount || 0).toLocaleString()}
                  </TableCell>

                  <TableCell className="h-11 px-4 py-0">{formatDateTime(publishedAt)}</TableCell>

                  <TableCell className="relative sticky right-0 z-10 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                    <CampaignRowActions item={item} onEdit={onEdit} onRefresh={onRefresh} />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <CampaignsPagination pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
      ) : null}
    </div>
  );
};

export default CampaignsTable;
