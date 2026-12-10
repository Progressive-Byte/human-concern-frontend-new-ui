"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Empty, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function EmptyState({ children }) {
  return (
    <Empty className="px-5 py-8">
      <EmptyTitle>{children}</EmptyTitle>
    </Empty>
  );
}

function Panel({ title, subtitle, children, loading }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {subtitle ? <p className="mt-1 text-[13px] text-muted-foreground">{subtitle}</p> : null}
      </div>
      <Card className="gap-0 overflow-hidden p-0">
        {loading ? (
          <div className="space-y-3 px-5 py-4">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : (
          children
        )}
      </Card>
    </section>
  );
}

/** Add-ons and forms — both are simple per-row tables. */
const CampaignBreakdownsSection = ({ data, loading }) => {
  const currency = data?.currency || "USD";
  const addons = Array.isArray(data?.addons) ? data.addons : [];
  const forms = Array.isArray(data?.forms) ? data.forms : [];

  return (
    <div className="space-y-6">
      <Panel
        title="Add-ons"
        subtitle="Add-ons selected through this campaign's forms (e.g. Qurbani regions are their own add-ons)."
        loading={loading}
      >
        {addons.length === 0 ? (
          <EmptyState>No add-ons were selected.</EmptyState>
        ) : (
          <div className="hc-table-scroll">
            <Table containerClassName="overflow-visible" className="min-w-[640px]">
              <TableHeader>
                <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                  <TableHead className="px-5">Add-on</TableHead>
                  <TableHead>Selections</TableHead>
                  <TableHead>Amount collected</TableHead>
                  <TableHead className="pr-5">% of campaign</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {addons.map((a, i) => (
                  <TableRow key={a.addOnId || i}>
                    <TableCell className="px-5 py-3 font-semibold">{a.name}</TableCell>
                    <TableCell className="py-3">{Number(a.selections || 0).toLocaleString()}</TableCell>
                    <TableCell className="py-3">{formatCurrency(a.amount, currency)}</TableCell>
                    <TableCell className="py-3 pr-5 text-muted-foreground">{a.percentOfCampaign}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <Panel title="Forms" subtitle="Every form of this campaign." loading={loading}>
        {forms.length === 0 ? (
          <EmptyState>No forms in this campaign yet.</EmptyState>
        ) : (
          <div className="hc-table-scroll">
            <Table containerClassName="overflow-visible" className="min-w-[900px]">
              <TableHeader>
                <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                  <TableHead className="px-5">Form</TableHead>
                  <TableHead>Goal</TableHead>
                  <TableHead>Donations</TableHead>
                  <TableHead>Donors</TableHead>
                  <TableHead>Raised</TableHead>
                  <TableHead>One-time</TableHead>
                  <TableHead className="pr-5">Recurring</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {forms.map((f) => (
                  <TableRow key={f.formId}>
                    <TableCell className="px-5 py-3 font-semibold">{f.formName}</TableCell>
                    <TableCell className="py-3 text-muted-foreground">
                      {f.goalAmount === null || f.goalAmount === undefined || Number(f.goalAmount) <= 0
                        ? "No target set"
                        : formatCurrency(f.goalAmount, currency)}
                    </TableCell>
                    <TableCell className="py-3">{Number(f.donations || 0).toLocaleString()}</TableCell>
                    <TableCell className="py-3">{Number(f.donors || 0).toLocaleString()}</TableCell>
                    <TableCell className="py-3 font-semibold">{formatCurrency(f.committed, currency)}</TableCell>
                    <TableCell className="py-3 text-muted-foreground">{formatCurrency(f.oneTimeAmount, currency)}</TableCell>
                    <TableCell className="py-3 pr-5 text-muted-foreground">{formatCurrency(f.recurringAmount, currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>
    </div>
  );
};

export default CampaignBreakdownsSection;
