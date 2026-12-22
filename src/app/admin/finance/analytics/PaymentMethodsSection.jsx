"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ShareList from "./ShareList";

const PaymentMethodsSection = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const rows = items.map((row) => ({
    key: row.label,
    label: row.label,
    sub: `${Number(row.count || 0).toLocaleString()} donations`,
    amount: row.amount,
    percent: row.percentOfTotal,
  }));

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="px-5 py-4">
        <CardTitle>Payment Methods</CardTitle>
        <CardDescription>Donations grouped by payment provider.</CardDescription>
      </CardHeader>
      <CardContent className="border-t p-0">
        <ShareList
          rows={rows}
          loading={loading}
          currency={currency}
          emptyText="No payments in this period."
        />
      </CardContent>
    </Card>
  );
};

export default PaymentMethodsSection;
