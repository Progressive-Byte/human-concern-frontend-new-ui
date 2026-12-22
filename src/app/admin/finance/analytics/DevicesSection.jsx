"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const DevicesSection = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const money = (value) => formatCurrency(Number(value || 0), currency);

  if (loading) {
    return (
      <Card className="gap-0 p-5">
        <Skeleton className="h-8 w-full rounded-md" />
        <Skeleton className="mt-3 h-8 w-full rounded-md" />
        <Skeleton className="mt-3 h-8 w-full rounded-md" />
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden p-0">
      {items.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          No device data in this period. Older donations show as Unknown.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-[560px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-5">Device</TableHead>
                <TableHead>Donations</TableHead>
                <TableHead>Donors</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead className="pr-5">Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.key}>
                  <TableCell className="px-5 py-3 font-semibold">{row.label}</TableCell>
                  <TableCell className="py-3">{Number(row.count || 0).toLocaleString()}</TableCell>
                  <TableCell className="py-3">{Number(row.donors || 0).toLocaleString()}</TableCell>
                  <TableCell className="py-3 font-semibold">{money(row.amount)}</TableCell>
                  <TableCell className="py-3 pr-5">
                    <div className="flex min-w-[120px] items-center gap-2">
                      <Progress
                        value={Math.min(100, Number(row.percentOfTotal || 0))}
                        className="w-20"
                        trackClassName="h-1.5"
                      />
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {Number(row.percentOfTotal || 0)}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
};

export default DevicesSection;
