"use client";

import { ChevronRight, Star } from "lucide-react";
import {
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getProviderLabel, getProviderIcon, getConfigId, shortId, getEnvironment } from "./constants";

export default function GatewayListTable({
  items = [],
  loading = false,
  selected = new Set(),
  onToggleSelect,
  onOpen,
  emptyTitle = "No gateway cards yet",
  emptyDescription = "Add your first gateway card to get started.",
}) {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Table className="min-w-[720px]">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="h-11 w-10 px-4" />
          <TableHead className={tableHeadClass}>Gateway</TableHead>
          <TableHead className={tableHeadClass}>Provider</TableHead>
          <TableHead className={tableHeadClass}>Mode</TableHead>
          <TableHead className={tableHeadClass}>Default</TableHead>
          <TableHead className={tableHeadClass}>Status</TableHead>
          <TableHead className="h-11 w-12 px-4" />
        </TableRow>
      </TableHeader>

      <TableBody>
        {loading ? (
          <AdminTableSkeletonRows colSpan={7} rows={2} height="h-14" />
        ) : rows.length === 0 ? (
          <AdminTableEmptyRow
            colSpan={7}
            title={emptyTitle}
            description={emptyDescription}
            height="h-[180px]"
          />
        ) : (
          rows.map((cfg, index) => {
            const provider = String(cfg?.provider || "").toLowerCase();
            const configurationId = getConfigId(cfg);
            const key = `${provider}-${configurationId}`;
            const name =
              String(cfg?.name || cfg?.label || cfg?.title || "").trim() ||
              `${getProviderLabel(provider)} ${index + 1}`;
            const isLive = getEnvironment(cfg) === "live";
            const enabled = Boolean(cfg?.enabled);
            const isDefault = Boolean(cfg?.isDefault);

            return (
              <TableRow
                key={key}
                className="group cursor-pointer hover:bg-muted/50"
                onClick={() => onOpen?.(cfg)}
              >
                <TableCell className="h-14 w-10 px-4 py-0" onClick={(event) => event.stopPropagation()}>
                  <Checkbox
                    checked={selected.has(key)}
                    aria-label={`Select ${name}`}
                    onCheckedChange={() => onToggleSelect?.(key)}
                  />
                </TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/40 text-base">
                      {getProviderIcon(provider)}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground" title={name}>
                        {name}
                      </div>
                      {configurationId ? (
                        <div className="truncate font-mono text-xs text-muted-foreground">
                          {shortId(configurationId)}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </TableCell>

                <TableCell className="h-14 px-4 py-0 text-sm text-muted-foreground">
                  {getProviderLabel(provider)}
                </TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <Badge variant="outline" className="gap-1.5 font-normal">
                    <span
                      className={`size-1.5 rounded-full ${isLive ? "bg-red-500" : "bg-amber-500"}`}
                    />
                    {isLive ? "Live" : "Test"}
                  </Badge>
                </TableCell>

                <TableCell className="h-14 px-4 py-0">
                  {isDefault ? (
                    <Badge variant="secondary" className="gap-1 font-normal">
                      <Star className="size-3" />
                      Default
                    </Badge>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <Badge variant="outline" className="gap-1.5 font-normal">
                    <span
                      className={`size-1.5 rounded-full ${
                        enabled ? "bg-emerald-500" : "bg-muted-foreground/40"
                      }`}
                    />
                    {enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </TableCell>

                <TableCell className="h-14 w-12 px-4 py-0 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Open ${name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen?.(cfg);
                    }}
                  >
                    <ChevronRight />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
