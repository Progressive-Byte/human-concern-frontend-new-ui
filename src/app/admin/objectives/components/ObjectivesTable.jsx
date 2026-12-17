import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ObjectiveRowActions from "./ObjectiveRowActions";
import ObjectiveStatusPill from "./ObjectiveStatusPill";


const ObjectivesTable = ({ items, loading, onEdit, onArchive, onRestore }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Table className={`${tableColumnClass("objectives")} min-w-[980px]`}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={tableHeadClass}>Objective</TableHead>
          <TableHead className={tableHeadClass}>Description</TableHead>
          <TableHead className={tableHeadClass}>Ramadan Only</TableHead>
          <TableHead className={tableHeadClass}>Status</TableHead>
          <AdminTableActionHead />
        </TableRow>
      </TableHeader>

      <TableBody>
        {loading ? (
          <AdminTableSkeletonRows colSpan={5} height="h-14" />
        ) : rows.length === 0 ? (
          <AdminTableEmptyRow colSpan={5} title="No objectives found" description="No objectives match these filters." />
        ) : (
          rows.map((item) => (
            <TableRow key={item?.id || item?.slug || item?.name} className="group hover:bg-muted/50">
              <TableCell className="h-14 max-w-[280px] px-4 py-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
                    {item?.iconEmoji || "🎯"}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground" title={item?.name || ""}>
                      {item?.name || "—"}
                    </div>
                    {item?.slug ? <div className="truncate text-xs text-muted-foreground">{item.slug}</div> : null}
                  </div>
                </div>
              </TableCell>

              <TableCell className="h-14 max-w-[480px] px-4 py-0 text-muted-foreground">
                <div className="truncate" title={item?.description || ""}>{item?.description || "—"}</div>
              </TableCell>

              <TableCell className="h-14 px-4 py-0">
                {item?.ramadanOnly ? <Badge variant="secondary">Yes</Badge> : <span className="text-muted-foreground">—</span>}
              </TableCell>

              <TableCell className="h-14 px-4 py-0">
                <ObjectiveStatusPill status={item?.status} />
              </TableCell>

              <AdminTableActionCell height="h-14">
                <ObjectiveRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
              </AdminTableActionCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
};

export default ObjectivesTable;
