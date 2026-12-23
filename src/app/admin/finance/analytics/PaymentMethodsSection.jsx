"use client";

import { Card, CardContent } from "@/components/ui/card";
import ShareList from "./ShareList";
import { pluralize } from "./pluralize";

const PaymentMethodsSection = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const rows = items.map((row) => ({
    key: row.label,
    label: row.label,
    sub: pluralize(row.count, "donation"),
    amount: row.amount,
    percent: row.percentOfTotal,
  }));

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <CardContent className="p-0">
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
