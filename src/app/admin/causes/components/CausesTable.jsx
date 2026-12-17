import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { Badge } from "@/components/ui/badge";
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
import CauseRowActions from "./CauseRowActions";
import CauseStatusPill from "./CauseStatusPill";

const TABLE_COLUMNS = [
  { key: "cause", label: "Cause", index: 1, fixed: true },
  { key: "code", label: "Cause Code", index: 2 },
  { key: "description", label: "Description", index: 3 },
  { key: "zakat", label: "Zakat Eligible", index: 4 },
  { key: "status", label: "Status", index: 5 },
  { key: "enabled", label: "Enabled", index: 6 },
  { key: "actions", label: "Actions", index: 7, fixed: true }
];

const CausesTable = ({ items, loading, onEdit, onToggleEnabled, onDelete, onArchive, onRestore }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <div className="space-y-3">
      <TableColumnPicker tableKey="causes" columns={TABLE_COLUMNS} />
    <Table className={`${tableColumnClass("causes")} min-w-[900px]`}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Cause</TableHead>
          <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Cause Code</TableHead>
          <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Description</TableHead>
          <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Zakat Eligible</TableHead>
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
              <TableCell colSpan={7} className="h-12 px-4 py-2">
                <Skeleton className="h-6 w-full rounded-md" />
              </TableCell>
            </TableRow>
          ))
        ) : rows.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={7} className="h-[240px] px-4 py-0 text-center">
              <div className="flex flex-col items-center justify-center">
                <p className="text-base font-semibold text-foreground">No causes found</p>
                <p className="mt-1 text-sm text-muted-foreground">No causes match these filters.</p>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          rows.map((item) => (
            <TableRow key={item?.id || item?.name} className="group hover:bg-muted/50">
              <TableCell className="h-12 w-[280px] max-w-[280px] px-4 py-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
                    {item?.icon || "❤️"}
                  </div>
                  <div className="min-w-0 truncate font-medium text-foreground" title={item?.name || ""}>
                    {item?.name || "—"}
                  </div>
                </div>
              </TableCell>

              <TableCell className="h-12 px-4 py-0">
                <Badge variant="secondary">{item?.fundCode || "—"}</Badge>
              </TableCell>

              <TableCell className="h-12 w-[320px] max-w-[320px] px-4 py-0 text-muted-foreground">
                <div className="truncate" title={item?.description || ""}>
                  {item?.description || "—"}
                </div>
              </TableCell>

              <TableCell className="h-12 px-4 py-0">
                {item?.zakatEligible ? <Badge variant="secondary">Yes</Badge> : <span className="text-muted-foreground">—</span>}
              </TableCell>

              <TableCell className="h-12 px-4 py-0">
                <CauseStatusPill status={item?.status} />
              </TableCell>

              <TableCell className="h-12 px-4 py-0">
                <Switch
                  checked={Boolean(item?.enabled)}
                  onCheckedChange={(next) => onToggleEnabled?.(item?.id, next)}
                />
              </TableCell>

              <TableCell className="relative sticky right-0 z-10 h-12 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                <CauseRowActions item={item} onEdit={onEdit} onDelete={onDelete} onArchive={onArchive} onRestore={onRestore} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
    </div>
  );
};

export default CausesTable;
