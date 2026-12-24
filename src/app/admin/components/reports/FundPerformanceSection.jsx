"use client";

import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatCurrency } from "@/utils/helpers";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const FundPerformanceSection = ({ data, loading, flat = false }) => {
  const currency = data?.currency || "USD";
  const items = Array.isArray(data?.items) ? data.items : [];
  const [expanded, setExpanded] = useState({});
  const [splitOpen, setSplitOpen] = useState({});

  function toggle(key) {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleSplit(key) {
    setSplitOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <Card className={`gap-0 overflow-hidden p-0 ${flat ? "ring-0" : ""}`}>
      <CardHeader className="flex flex-col gap-1 px-5 pt-4 pb-1 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">Fund code &amp; designation performance</CardTitle>
          <CardDescription className="text-xs">Grouped by fund code.</CardDescription>
        </div>
        <div className="text-xs text-muted-foreground sm:text-sm">
          Total received:{" "}
          <span className="font-semibold tabular-nums text-foreground">{formatCurrency(data?.total || 0, currency)}</span>
        </div>
      </CardHeader>

      {loading ? (
        <div className="space-y-3 px-5 py-4">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ) : items.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No fund donations for this campaign yet.</div>
      ) : (
        <CardContent className="p-0">
          <div className="divide-y divide-border sm:hidden">
            {items.map((f, i) => {
              const key = `${f.fundCode}-${i}`;
              const hasDesignations = Array.isArray(f.designations) && f.designations.length > 0;
              const splitIsOpen = Boolean(splitOpen[key]);
              return (
                <div key={key} className="space-y-2 px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Badge variant="secondary" className="font-mono">{f.fundCode || "—"}</Badge>
                      <div className="mt-1.5 break-words text-sm font-medium text-foreground">{f.fundName}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold tabular-nums text-foreground">
                        {formatCurrency(f.amount, currency)}
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">{f.percentOfTotal}%</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{Number(f.donationCount || 0).toLocaleString()} donations</span>
                    <button
                      type="button"
                      aria-expanded={splitIsOpen}
                      onClick={() => toggleSplit(key)}
                      className="inline-flex items-center gap-1 font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    >
                      {splitIsOpen ? "Hide split" : "Show split"}
                      <ChevronDown
                        className={`size-3.5 transition-transform ${splitIsOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {splitIsOpen ? (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>One-time: <span className="text-foreground">{formatCurrency(f.oneTimeAmount, currency)}</span></span>
                      <span>Recurring: <span className="text-foreground">{formatCurrency(f.recurringAmount, currency)}</span></span>
                    </div>
                  ) : null}

                  {hasDesignations ? (
                    <div>
                      <button
                        type="button"
                        aria-expanded={Boolean(expanded[key])}
                        onClick={() => toggle(key)}
                        className="flex w-full items-center justify-between gap-3 border-t border-border pt-2 text-left text-xs font-medium text-muted-foreground"
                      >
                        <span>
                          {f.designations.length} designation
                          {f.designations.length !== 1 ? "s" : ""}
                        </span>
                        <ChevronDown
                          className={`size-4 shrink-0 transition-transform ${expanded[key] ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      {expanded[key] ? (
                        <div className="mt-2 space-y-1 rounded-lg bg-muted/40 p-2">
                          {f.designations.map((d, di) => (
                            <div key={`${key}-d-${di}`} className="flex items-start justify-between gap-3 text-xs">
                              <div className="min-w-0">
                                <div className="break-words text-muted-foreground">{d.designation}</div>
                                <div className="mt-0.5 text-[11px] text-muted-foreground">
                                  {Number(d.donationCount || 0).toLocaleString()} donations
                                </div>
                              </div>
                              <span className="shrink-0 tabular-nums text-foreground">
                                {formatCurrency(d.amount, currency)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="hidden sm:block">
            <Table containerClassName="hc-table-scroll" className="min-w-[640px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Fund code</TableHead>
                  <TableHead className={tableHeadClass}>Fund / cause</TableHead>
                  <TableHead className={tableHeadRightClass}>Donations</TableHead>
                  <TableHead className={tableHeadRightClass}>Total</TableHead>
                  <TableHead className={tableHeadRightClass}>Split</TableHead>
                  <TableHead className={tableHeadRightClass}>% of total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((f, i) => {
                  const key = `${f.fundCode}-${i}`;
                  const hasDesignations = Array.isArray(f.designations) && f.designations.length > 0;
                  return (
                    <Fragment key={key}>
                      <TableRow className="hover:bg-muted/50">
                        <TableCell className="h-12 px-4 py-0 font-mono text-xs">{f.fundCode || "—"}</TableCell>
                        <TableCell className="h-12 px-4 py-0">
                          <div className="font-medium">{f.fundName}</div>
                          {hasDesignations ? (
                            <Button
                              type="button"
                              variant="link"
                              size="sm"
                              onClick={() => toggle(key)}
                              className="mt-0.5 h-auto px-0 text-xs text-muted-foreground"
                            >
                              {expanded[key] ? "Hide" : "Show"} {f.designations.length} designation
                              {f.designations.length !== 1 ? "s" : ""}
                            </Button>
                          ) : null}
                        </TableCell>
                        <TableCell className="h-12 px-4 py-0 text-right tabular-nums">{Number(f.donationCount || 0).toLocaleString()}</TableCell>
                        <TableCell className="h-12 px-4 py-0 text-right font-semibold tabular-nums">{formatCurrency(f.amount, currency)}</TableCell>
                        <TableCell className="h-12 px-4 py-0 text-right text-xs tabular-nums text-muted-foreground">
                          <div>One-time {formatCurrency(f.oneTimeAmount, currency)}</div>
                          <div>Recurring {formatCurrency(f.recurringAmount, currency)}</div>
                        </TableCell>
                        <TableCell className="h-12 px-4 py-0 text-right tabular-nums">{f.percentOfTotal}%</TableCell>
                      </TableRow>
                      {expanded[key] && hasDesignations
                        ? f.designations.map((d, di) => (
                            <TableRow key={`${key}-d-${di}`} className="bg-muted/50">
                              <TableCell className="h-10 px-4 py-0 text-xs text-muted-foreground">↳</TableCell>
                              <TableCell className="h-10 px-4 py-0 text-xs text-muted-foreground">{d.designation}</TableCell>
                              <TableCell className="h-10 px-4 py-0 text-xs text-muted-foreground">{Number(d.donationCount || 0).toLocaleString()}</TableCell>
                              <TableCell className="h-10 px-4 py-0 text-xs text-muted-foreground">{formatCurrency(d.amount, currency)}</TableCell>
                              <TableCell className="h-10 px-4 py-0" />
                              <TableCell className="h-10 px-4 py-0" />
                            </TableRow>
                          ))
                        : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default FundPerformanceSection;
