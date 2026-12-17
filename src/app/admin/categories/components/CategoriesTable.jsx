import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import CategoryRowActions from "./CategoryRowActions";
import CategoryStatusPill from "./CategoryStatusPill";

function PaginationBar({ pagination, onPrev, onNext }) {
  if (!pagination) return null;

  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 10);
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

const TABLE_COLUMNS = [
  { key: "category", label: "Category", index: 1, fixed: true },
  { key: "status", label: "Status", index: 2 },
  { key: "actions", label: "Actions", index: 3, fixed: true }
];

const CategoriesTable = ({ items, loading, pagination, onPrevPage, onNextPage, onEdit, onArchive, onRestore }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <div className="space-y-4">
      <TableColumnPicker tableKey="categories" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("categories")} min-w-[560px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 w-[420px] max-w-[420px] px-4 text-xs font-semibold text-foreground">
              Category
            </TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Status</TableHead>
            <TableHead className="relative sticky right-0 z-20 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            [0, 1, 2, 3].map((row) => (
              <TableRow key={row} className="hover:bg-transparent">
                <TableCell colSpan={3} className="h-11 px-4 py-2">
                  <Skeleton className="h-6 w-full rounded-md" />
                </TableCell>
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={3} className="h-[240px] px-4 py-0 text-center">
                <div className="flex flex-col items-center justify-center">
                  <p className="text-base font-semibold text-foreground">No categories found</p>
                  <p className="mt-1 text-sm text-muted-foreground">No categories match these filters.</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((item) => (
              <TableRow key={item?.id || item?.name} className="group hover:bg-muted/50">
                <TableCell className="h-11 w-[420px] max-w-[420px] px-4 py-0">
                  <div className="truncate font-medium text-foreground" title={item?.name || ""}>
                    {item?.name || "—"}
                  </div>
                </TableCell>

                <TableCell className="h-11 px-4 py-0">
                  <CategoryStatusPill status={item?.status} />
                </TableCell>

                <TableCell className="relative sticky right-0 z-10 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                  <CategoryRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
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

export default CategoriesTable;
