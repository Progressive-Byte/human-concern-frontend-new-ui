import { Button } from "@/components/ui/button";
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
import CategoryRowActions from "./CategoryRowActions";
import CategoryStatusPill from "./CategoryStatusPill";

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

const CategoriesTable = ({ items, loading, pagination, onPrevPage, onNextPage, onEdit, onArchive, onRestore }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Categories</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No categories found</div>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[980px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => (
                <TableRow key={item?.id || item?.name}>
                  <TableCell className="px-5 py-4 align-top">
                    <div className="font-semibold text-foreground">{item?.name || "—"}</div>
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <CategoryStatusPill status={item?.status} />
                  </TableCell>

                  <TableCell className="py-4 pr-5 align-top text-right">
                    <CategoryRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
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
export default CategoriesTable;
