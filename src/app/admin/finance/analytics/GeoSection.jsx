"use client";

import { Card, CardContent } from "@/components/ui/card";
import ShareList from "./ShareList";
import { pluralize } from "./pluralize";

const GeoSection = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const rows = items.map((row) => ({
    key: row.country,
    label: row.country,
    sub: `${pluralize(row.count, "donation")} · ${pluralize(row.donors, "donor")}`,
    amount: row.amount,
    percent: row.percentOfTotal,
  }));

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <CardContent className="hc-mini-scroll max-h-[440px] overflow-y-auto p-0">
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
