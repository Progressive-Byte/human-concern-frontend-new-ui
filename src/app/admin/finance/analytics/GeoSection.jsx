"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ShareList from "./ShareList";

const GeoSection = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const rows = items.map((row) => ({
    key: row.country,
    label: row.country,
    sub: `${Number(row.count || 0).toLocaleString()} donations · ${Number(row.donors || 0).toLocaleString()} donors`,
    amount: row.amount,
    percent: row.percentOfTotal,
  }));

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="px-5 py-4">
        <CardTitle>Geo</CardTitle>
        <CardDescription>Donations grouped by the country saved on the donor address.</CardDescription>
      </CardHeader>
      <CardContent className="max-h-[440px] overflow-y-auto border-t p-0">
        <ShareList
          rows={rows}
          loading={loading}
          currency={currency}
          emptyText="No donor country data in this period."
        />
      </CardContent>
    </Card>
  );
};

export default GeoSection;
