import { Card } from "@/components/ui/card";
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

const CausesTable = ({ items, loading, onEdit, onToggleEnabled, onDelete, onArchive, onRestore }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Causes ({rows.length})</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No causes found</div>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-245">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Cause</TableHead>
                <TableHead>Cause Code</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Zakat Eligible</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Enabled</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => (
                <TableRow key={item?.id || item?.name}>
                  <TableCell className="px-5 py-4 align-top">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-lg">
                        {item?.icon || "❤️"}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground">{item?.name || "—"}</div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <Badge variant="secondary">{item?.fundCode || "—"}</Badge>
                  </TableCell>

                  <TableCell className="py-4 align-top text-muted-foreground">
                    <div className="max-w-130 truncate">{item?.description || "—"}</div>
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    {item?.zakatEligible ? <Badge variant="secondary">Yes</Badge> : <span className="text-muted-foreground">—</span>}
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <CauseStatusPill status={item?.status} />
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <Switch
                      checked={Boolean(item?.enabled)}
                      onCheckedChange={(next) => onToggleEnabled?.(item?.id, next)}
                    />
                  </TableCell>

                  <TableCell className="py-4 pr-5 align-top text-right">
                    <CauseRowActions item={item} onEdit={onEdit} onDelete={onDelete} onArchive={onArchive} onRestore={onRestore} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
}
export default CausesTable;
