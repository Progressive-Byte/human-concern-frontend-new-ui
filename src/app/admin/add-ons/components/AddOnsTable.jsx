import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatCurrency } from "@/utils/helpers";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AddOnRowActions from "./AddOnRowActions";
import AddOnStatusPill from "./AddOnStatusPill";

function PaginationBar({ pagination, onPrev, onNext }) {
  if (!pagination) return null;

  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const total = Number(pagination?.total || 0);
  const totalPages = Number(pagination?.totalPages || 1);

  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {start} - {end} of {total}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onPrev}
            disabled={page <= 1}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>

          <span className="grid size-7 place-items-center rounded border border-border text-xs font-medium text-foreground">
            {page}
          </span>

          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onNext}
            disabled={page >= totalPages}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <span className="text-sm text-muted-foreground">{limit} per page</span>
    </div>
  );
}

function pricingTypeLabel(pricing) {
  const t = String(pricing?.type || "").toLowerCase();
  if (t === "formula") return "Formula";
  return "Fixed";
}

const TABLE_COLUMNS = [
  { key: "addon", label: "Add-On", index: 1, fixed: true },
  { key: "amount", label: "Amount", index: 2 },
  { key: "fund", label: "Fund / Designation", index: 3 },
  { key: "pricingType", label: "Pricing Type", index: 4 },
  { key: "status", label: "Status", index: 5 },
  { key: "enabled", label: "Enabled", index: 6 },
  { key: "actions", label: "Actions", index: 7, fixed: true }
];

const AddOnsTable = ({
  items,
  loading,
  pagination,
  onPrevPage,
  onNextPage,
  onEdit,
  onToggleEnabled,
  onArchive,
  onRestore,
}) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <div className="space-y-4">
      <TableColumnPicker tableKey="addons" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("addons")} min-w-[980px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Add-On</TableHead>
            <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Amount</TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Fund / Designation</TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Pricing Type</TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Status</TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Enabled</TableHead>
            <TableHead className="relative sticky right-0 z-20 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            [0, 1, 2, 3].map((row) => (
              <TableRow key={row} className="hover:bg-transparent">
                <TableCell colSpan={7} className="h-14 px-4 py-2">
                  <Skeleton className="h-6 w-full rounded-md" />
                </TableCell>
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={7} className="h-[240px] px-4 py-0 text-center">
                <div className="flex flex-col items-center justify-center">
                  <p className="text-base font-semibold text-foreground">No add-ons found</p>
                  <p className="mt-1 text-sm text-muted-foreground">No add-ons match these filters.</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((item) => (
              <TableRow key={item?.id || item?.addonName} className="group hover:bg-muted/50">
                <TableCell className="h-14 w-[320px] max-w-[320px] px-4 py-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
                      {item?.iconEmoji || "🎁"}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground" title={item?.addonName || ""}>
                        {item?.addonName || "—"}
                      </div>
                      {item?.shortDescription ? (
                        <div className="truncate text-xs text-muted-foreground" title={item.shortDescription}>
                          {item.shortDescription}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </TableCell>

                <TableCell className="h-14 px-4 py-0 text-right">
                  <div className="font-semibold text-foreground">{formatCurrency(Number(item?.amount || 0))}</div>
                  {item?.amountFieldLabel ? <div className="mt-1 text-xs text-muted-foreground">{item.amountFieldLabel}</div> : null}
                </TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <div className="font-mono text-xs text-foreground">{item?.fundCode || "—"}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{item?.designationCode || "General"}</div>
                </TableCell>

                <TableCell className="h-14 px-4 py-0 text-foreground">{pricingTypeLabel(item?.pricing)}</TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <AddOnStatusPill status={item?.status} />
                </TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <Switch
                    checked={Boolean(item?.enabled)}
                    onCheckedChange={(next) => onToggleEnabled?.(item?.id, next)}
                  />
                </TableCell>

                <TableCell className="relative sticky right-0 z-10 h-14 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                  <AddOnRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <PaginationBar pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
    </div>
  );
};

export default AddOnsTable;
