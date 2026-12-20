"use client";

import { ChevronRight } from "lucide-react";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getProviderLabel, getProviderIcon, getConfigId, shortId, getEnvironment } from "./constants";

const headClass = "h-11 px-4 text-xs font-semibold text-foreground";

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
    <div className="rounded-lg border">
      <Table className="min-w-[720px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 w-10 px-4" />
            <TableHead className={headClass}>Gateway</TableHead>
            <TableHead className={headClass}>Provider</TableHead>
            <TableHead className={headClass}>Mode</TableHead>
            <TableHead className={headClass}>Default</TableHead>
            <TableHead className={headClass}>Status</TableHead>
            <TableHead className="h-11 w-12 px-4" />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            [0, 1].map((row) => (
              <TableRow key={row} className="hover:bg-transparent">
                <TableCell colSpan={7} className="h-14 px-4 py-2">
                  <Skeleton className="h-6 w-full rounded-md" />
                </TableCell>
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={7} className="h-[180px] px-4 py-0 text-center">
                <div className="text-sm font-semibold text-foreground">{emptyTitle}</div>
                <div className="mt-1 text-xs text-muted-foreground">{emptyDescription}</div>
              </TableCell>
            </TableRow>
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
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-base">
                        {getProviderIcon(provider)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-foreground" title={name}>
                          {name}
                        </div>
                        {configurationId ? (
                          <div className="truncate font-mono text-[11px] text-muted-foreground">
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
                    <Badge
                      variant="outline"
                      className={
                        isLive
                          ? "border-red-200 bg-red-50 text-red-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }
                    >
                      {isLive ? "LIVE" : "TEST"}
                    </Badge>
                  </TableCell>

                  <TableCell className="h-14 px-4 py-0">
                    {isDefault ? (
                      <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
                        Default
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  <TableCell className="h-14 px-4 py-0">
                    <StatusBadge tone={enabled ? "success" : "muted"}>
                      {enabled ? "Enabled" : "Disabled"}
                    </StatusBadge>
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
    </div>
  );
}
