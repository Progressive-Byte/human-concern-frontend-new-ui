import { formatCurrency } from "@/utils/helpers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

function PaginationBar({ pagination, onPrev, onNext }) {
  if (!pagination) return null;

  const page = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);

  return (
    <div className="flex items-center justify-between border-t px-5 py-4">
      <div className="text-xs text-muted-foreground">
        Page <span className="font-semibold text-foreground">{page}</span> of{" "}
        <span className="font-semibold text-foreground">{totalPages}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={page <= 1}>
          Previous
        </Button>
        <Button variant="outline" size="sm" onClick={onNext} disabled={page >= totalPages}>
          Next
        </Button>
      </div>
    </div>
  );
}

function pricingTypeLabel(pricing) {
  const t = String(pricing?.type || "").toLowerCase();
  if (t === "formula") return "Formula";
  return "Fixed";
}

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
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Add-Ons</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No add-ons found</div>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[1100px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Add-On</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Fund / Designation</TableHead>
                <TableHead>Pricing Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Enabled</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => (
                <TableRow key={item?.id || item?.addonName}>
                  <TableCell className="px-5 py-4 align-top">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-lg">
                        {item?.iconEmoji || "🎁"}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground">{item?.addonName || "—"}</div>
                        {item?.shortDescription ? (
                          <div className="mt-1 max-w-[520px] truncate text-xs text-muted-foreground">{item.shortDescription}</div>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <div className="font-semibold text-foreground">{formatCurrency(Number(item?.amount || 0))}</div>
                    {item?.amountFieldLabel ? <div className="mt-1 text-xs text-muted-foreground">{item.amountFieldLabel}</div> : null}
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <div className="font-mono text-xs text-foreground">{item?.fundCode || "—"}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{item?.designationCode || "General"}</div>
                  </TableCell>

                  <TableCell className="py-4 align-top text-foreground">{pricingTypeLabel(item?.pricing)}</TableCell>

                  <TableCell className="py-4 align-top">
                    <AddOnStatusPill status={item?.status} />
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <Switch
                      checked={Boolean(item?.enabled)}
                      onCheckedChange={(next) => onToggleEnabled?.(item?.id, next)}
                    />
                  </TableCell>

                  <TableCell className="py-4 pr-5 align-top text-right">
                    <AddOnRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <PaginationBar pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
    </Card>
  );
}
export default AddOnsTable;
