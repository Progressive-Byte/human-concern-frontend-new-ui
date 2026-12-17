import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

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
import DesignationRowActions from "./DesignationRowActions";
import DesignationStatusPill from "./DesignationStatusPill";

const TABLE_COLUMNS = [
  { key: "code", label: "Designation Code", index: 1, fixed: true },
  { key: "name", label: "Designation Name", index: 2 },
  { key: "status", label: "Status", index: 3 },
  { key: "actions", label: "Actions", index: 4, fixed: true }
];

const DesignationsTable = ({ items, loading, onEdit, onArchive, onRestore }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <div className="space-y-3">
      <TableColumnPicker tableKey="designations" columns={TABLE_COLUMNS} />
    <Table className={`${tableColumnClass("designations")} min-w-[680px]`}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Designation Code</TableHead>
          <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Designation Name</TableHead>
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
              <TableCell colSpan={4} className="h-11 px-4 py-2">
                <Skeleton className="h-6 w-full rounded-md" />
              </TableCell>
            </TableRow>
          ))
        ) : rows.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={4} className="h-[240px] px-4 py-0 text-center">
              <div className="flex flex-col items-center justify-center">
                <p className="text-base font-semibold text-foreground">No designations found</p>
                <p className="mt-1 text-sm text-muted-foreground">No designations match these filters.</p>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          rows.map((item) => (
            <TableRow key={item?.id || item?.code} className="group hover:bg-muted/50">
              <TableCell className="h-11 px-4 py-0">
                <Badge variant="secondary">{item?.code || "—"}</Badge>
              </TableCell>

              <TableCell className="h-11 w-[360px] max-w-[360px] px-4 py-0">
                <div className="truncate font-medium text-foreground" title={item?.name || ""}>
                  {item?.name || "—"}
                </div>
              </TableCell>

              <TableCell className="h-11 px-4 py-0">
                <DesignationStatusPill status={item?.status} />
              </TableCell>

              <TableCell className="relative sticky right-0 z-10 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                <DesignationRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
    </div>
  );
};

export default DesignationsTable;
