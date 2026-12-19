"use client";

import { Fragment, useState } from "react";
import { formatCurrency } from "@/utils/helpers";
import { tableHeadClass } from "@/app/admin/components/AdminTableParts";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const FundPerformanceSection = ({ data, loading }) => {
  const currency = data?.currency || "USD";
  const items = Array.isArray(data?.items) ? data.items : [];
  const [expanded, setExpanded] = useState({});

  function toggle(key) {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0">
      <CardHeader className="px-5 py-3.5">
        <CardTitle className="text-base">Cause code &amp; designation performance</CardTitle>
        <CardDescription className="text-xs">
          A designation is shown only when a payment line records one. Gift lines without a designation are left unassigned, never split.
        </CardDescription>
        <CardAction className="text-sm text-muted-foreground">
          Total received:{" "}
          <span className="font-semibold text-foreground">{formatCurrency(data?.total || 0, currency)}</span>
        </CardAction>
      </CardHeader>
      <div className="border-t" />

      {loading ? (
        <div className="space-y-3 px-5 py-4">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ) : items.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No fund donations in this period.</div>
      ) : (
        <CardContent className="p-0">
        <div className="w-full overflow-x-auto overflow-y-hidden">
          <Table className="min-w-[900px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={tableHeadClass}>Cause code</TableHead>
                <TableHead className={tableHeadClass}>Fund / cause</TableHead>
                <TableHead className={tableHeadClass}>Donations</TableHead>
                <TableHead className={tableHeadClass}>Total</TableHead>
                <TableHead className={tableHeadClass}>One-time</TableHead>
                <TableHead className={tableHeadClass}>Recurring</TableHead>
                <TableHead className={tableHeadClass}>% of total</TableHead>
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
                      <TableCell className="h-12 px-4 py-0">{Number(f.donationCount || 0).toLocaleString()}</TableCell>
                      <TableCell className="h-12 px-4 py-0 font-semibold">{formatCurrency(f.amount, currency)}</TableCell>
                      <TableCell className="h-12 px-4 py-0 text-muted-foreground">{formatCurrency(f.oneTimeAmount, currency)}</TableCell>
                      <TableCell className="h-12 px-4 py-0 text-muted-foreground">{formatCurrency(f.recurringAmount, currency)}</TableCell>
                      <TableCell className="h-12 px-4 py-0">{f.percentOfTotal}%</TableCell>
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
