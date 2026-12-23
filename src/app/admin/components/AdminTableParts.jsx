import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";

export const tableHeadClass = "h-11 px-4 text-xs font-semibold text-foreground";
export const tableHeadRightClass = "h-11 px-4 text-right text-xs font-semibold text-foreground";

export function stickyHeadClass(height = "h-11", width = "w-10 min-w-[40px] max-w-[40px]") {
  return `relative sticky right-0 z-20 ${height} ${width} border-l border-border bg-background px-1 text-right before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent`;
}

export function stickyCellClass(height = "h-11", width = "w-10 min-w-[40px] max-w-[40px]") {
  return `relative sticky right-0 z-10 ${height} ${width} border-l border-border bg-background px-1 py-0 text-right group-hover:bg-muted before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent`;
}

export function AdminTableSkeletonRows({ colSpan, rows = 4, height = "h-11" }) {
  return Array.from({ length: rows }).map((_, row) => (
    <TableRow key={row} className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className={`${height} px-4 py-2`}>
        <Skeleton className="h-6 w-full rounded-md" />
      </TableCell>
    </TableRow>
  ));
}

export function AdminTableEmptyRow({ colSpan, title, description, action = null, height = "h-[240px]" }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className={`${height} px-4 py-0 text-center`}>
        <div className="flex flex-col items-center justify-center">
          <p className="text-base font-semibold text-foreground">{title}</p>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function AdminTableActionHead({ height = "h-11", width }) {
  return (
    <TableHead className={stickyHeadClass(height, width)}>
      <span className="sr-only">Actions</span>
    </TableHead>
  );
}

export function AdminTableActionCell({ children, height = "h-11", width, className = "" }) {
  return <TableCell className={`${stickyCellClass(height, width)} ${className}`.trim()}>{children}</TableCell>;
}
