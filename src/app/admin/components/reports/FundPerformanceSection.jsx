"use client";

import { Fragment, useState } from "react";
import { formatCurrency } from "@/utils/helpers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Cause code &amp; designation performance</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            A designation is shown only when a payment line records one. Gift lines without a designation are left unassigned, never split.
          </p>
        </div>
        <div className="text-[13px] text-muted-foreground">
          Total received:{" "}
          <span className="font-semibold text-foreground">{formatCurrency(data?.total || 0, currency)}</span>
        </div>
      </div>

      <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0">
        {loading ? (
          <div className="space-y-3 px-5 py-4">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">No fund donations in this period.</div>
        ) : (
          <div className="hc-table-scroll">
            <Table containerClassName="overflow-visible" className="min-w-[900px]">
              <TableHeader>
                <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                  <TableHead className="px-5">Cause code</TableHead>
                  <TableHead>Fund / cause</TableHead>
                  <TableHead>Donations</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>One-time</TableHead>
                  <TableHead>Recurring</TableHead>
                  <TableHead className="pr-5">% of total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((f, i) => {
                  const key = `${f.fundCode}-${i}`;
                  const hasDesignations = Array.isArray(f.designations) && f.designations.length > 0;
                  return (
                    <Fragment key={key}>
                      <TableRow>
                        <TableCell className="px-5 py-3 align-top font-mono text-xs">{f.fundCode || "—"}</TableCell>
                        <TableCell className="py-3 align-top">
                          <div className="font-semibold">{f.fundName}</div>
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
                        <TableCell className="py-3 align-top">{Number(f.donationCount || 0).toLocaleString()}</TableCell>
                        <TableCell className="py-3 align-top font-semibold">{formatCurrency(f.amount, currency)}</TableCell>
                        <TableCell className="py-3 align-top text-muted-foreground">{formatCurrency(f.oneTimeAmount, currency)}</TableCell>
                        <TableCell className="py-3 align-top text-muted-foreground">{formatCurrency(f.recurringAmount, currency)}</TableCell>
                        <TableCell className="py-3 pr-5 align-top">{f.percentOfTotal}%</TableCell>
                      </TableRow>
                      {expanded[key] && hasDesignations
                        ? f.designations.map((d, di) => (
                            <TableRow key={`${key}-d-${di}`} className="bg-muted/50">
                              <TableCell className="px-5 py-2 align-top text-xs text-muted-foreground">↳</TableCell>
                              <TableCell className="py-2 align-top text-xs text-muted-foreground">{d.designation}</TableCell>
                              <TableCell className="py-2 align-top text-xs text-muted-foreground">{Number(d.donationCount || 0).toLocaleString()}</TableCell>
                              <TableCell className="py-2 align-top text-xs text-muted-foreground">{formatCurrency(d.amount, currency)}</TableCell>
                              <TableCell className="py-2 align-top" />
                              <TableCell className="py-2 align-top" />
                              <TableCell className="py-2 pr-5 align-top" />
                            </TableRow>
                          ))
                        : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </section>
  );
};

export default FundPerformanceSection;
