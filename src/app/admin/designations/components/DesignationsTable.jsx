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
import DesignationRowActions from "./DesignationRowActions";
import DesignationStatusPill from "./DesignationStatusPill";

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

const DesignationsTable = ({ items, loading, onEdit, onArchive, onRestore }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Designations ({rows.length})</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No designations found</div>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-200">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Designation Code</TableHead>
                <TableHead>Designation Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => (
                <TableRow key={item?.id || item?.code}>
                  <TableCell className="px-5 py-4 align-top">
                    <Badge variant="secondary">{item?.code || "—"}</Badge>
                  </TableCell>

                  <TableCell className="py-4 align-top font-semibold text-foreground">{item?.name || "—"}</TableCell>

                  <TableCell className="py-4 align-top">
                    <DesignationStatusPill status={item?.status} />
                  </TableCell>

                  <TableCell className="py-4 pr-5 align-top text-right">
                    <DesignationRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
};

export default DesignationsTable;
