"use client";

import { Fragment, useState } from "react";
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

  function toggle(key) {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <Card className={`gap-0 overflow-hidden p-0 ${flat ? "ring-0" : ""}`}>
      <CardHeader className="flex flex-col gap-1 px-5 pt-4 pb-1 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">Fund code &amp; designation performance</CardTitle>
          <CardDescription className="text-xs">
            Gift lines grouped by fund code. Designations appear only when a payment line records one.
          </CardDescription>
        </div>
        <div className="text-xs text-muted-foreground sm:text-sm">
          Total received:{" "}
          <span className="font-semibold text-foreground">{formatCurrency(data?.total || 0, currency)}</span>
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

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Donations: <strong className="font-medium text-foreground">{Number(f.donationCount || 0).toLocaleString()}</strong></span>
                    <span>One-time: <strong className="font-medium text-foreground">{formatCurrency(f.oneTimeAmount, currency)}</strong></span>
                    <span>Recurring: <strong className="font-medium text-foreground">{formatCurrency(f.recurringAmount, currency)}</strong></span>
                  </div>

                  {hasDesignations ? (
                    <div>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        onClick={() => toggle(key)}
                        className="h-auto px-0 text-xs text-muted-foreground"
                      >
                        {expanded[key] ? "Hide" : "Show"} {f.designations.length} designation
                        {f.designations.length !== 1 ? "s" : ""}
                      </Button>
                      {expanded[key] ? (
                        <div className="mt-2 space-y-1 rounded-lg bg-muted/40 p-2">
                          {f.designations.map((d, di) => (
                            <div key={`${key}-d-${di}`} className="flex items-center justify-between gap-3 text-xs">
                              <span className="min-w-0 break-words text-muted-foreground">{d.designation}</span>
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
            <Table containerClassName="hc-table-scroll" className="min-w-[760px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Fund code</TableHead>
                  <TableHead className={tableHeadClass}>Fund / cause</TableHead>
                  <TableHead className={tableHeadRightClass}>Donations</TableHead>
                  <TableHead className={tableHeadRightClass}>Total</TableHead>
                  <TableHead className={tableHeadRightClass}>One-time</TableHead>
                  <TableHead className={tableHeadRightClass}>Recurring</TableHead>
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
                        <TableCell className="h-12 px-4 py-0 text-right tabular-nums text-muted-foreground">{formatCurrency(f.oneTimeAmount, currency)}</TableCell>
                        <TableCell className="h-12 px-4 py-0 text-right tabular-nums text-muted-foreground">{formatCurrency(f.recurringAmount, currency)}</TableCell>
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
