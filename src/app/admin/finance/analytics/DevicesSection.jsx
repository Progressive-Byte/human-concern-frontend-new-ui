"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ShareList from "./ShareList";

const DevicesSection = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const rows = items.map((row) => ({
    key: row.key,
    label: row.label,
    sub: `${Number(row.count || 0).toLocaleString()} donations · ${Number(row.donors || 0).toLocaleString()} donors`,
    amount: row.amount,
    percent: row.percentOfTotal,
  }));

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="px-5 py-4">
        <CardTitle>Devices</CardTitle>
        <CardDescription>
          Donations by device type captured from checkout. Older donations show Unknown.
        </CardDescription>
      </CardHeader>
      <CardContent className="border-t p-0">
        <ShareList
          rows={rows}
          loading={loading}
          currency={currency}
          emptyText="No device data in this period."
        />
      </CardContent>
    </Card>
  );
};

export default DevicesSection;
