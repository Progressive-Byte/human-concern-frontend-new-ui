"use client";

import { formatCurrency } from "@/utils/helpers";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
import { Button } from "@/components/ui/button";
import { CardAction } from "@/components/ui/card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

function Panel({ title, subtitle, children, loading, action }) {
  return (
    <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-base">{title}</CardTitle>
        {subtitle ? <CardDescription className="text-xs">{subtitle}</CardDescription> : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      {loading ? (
        <div className="space-y-3 px-5 py-4">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ) : (
        <CardContent className="p-0">{children}</CardContent>
      )}
    </Card>
  );
}

/** Add-ons and forms — both are simple per-row tables. */
const CampaignBreakdownsSection = ({ data, loading, onManageForms }) => {
  const currency = data?.currency || "USD";
  const addons = Array.isArray(data?.addons) ? data.addons : [];
  const forms = Array.isArray(data?.forms) ? data.forms : [];
  const previewForms = forms.slice(0, 5);

  return (
    <div className="space-y-4">
      <Panel
        title="Add-ons"
        subtitle="Add-ons selected through this campaign's forms (e.g. Qurbani regions are their own add-ons)."
        loading={loading}
      >
        {addons.length === 0 ? (
          <EmptyState>No add-ons were selected.</EmptyState>
        ) : (
          <div className="w-full overflow-x-auto overflow-y-hidden">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Add-on</TableHead>
                  <TableHead className={tableHeadRightClass}>Selections</TableHead>
                  <TableHead className={tableHeadRightClass}>Amount collected</TableHead>
                  <TableHead className={tableHeadRightClass}>% of campaign</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {addons.map((a, i) => (
                  <TableRow key={a.addOnId || i} className="hover:bg-muted/50">
                    <TableCell className="h-11 px-4 py-0 font-medium">{a.name}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">{Number(a.selections || 0).toLocaleString()}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">{formatCurrency(a.amount, currency)}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums text-muted-foreground">{a.percentOfCampaign}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <Panel
        title="Forms"
        subtitle={forms.length > previewForms.length ? `Top ${previewForms.length} of ${forms.length} forms by raised.` : "Forms in this campaign."}
        loading={loading}
        action={
          onManageForms ? (
            <Button type="button" variant="secondary" size="sm" onClick={onManageForms}>
              Manage forms
            </Button>
          ) : null
        }
      >
        {forms.length === 0 ? (
          <EmptyState>No forms in this campaign yet.</EmptyState>
        ) : (
          <div className="w-full overflow-x-auto overflow-y-hidden">
            <Table className="min-w-[900px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Form</TableHead>
                  <TableHead className={tableHeadRightClass}>Goal</TableHead>
                  <TableHead className={tableHeadRightClass}>Donations</TableHead>
                  <TableHead className={tableHeadRightClass}>Donors</TableHead>
                  <TableHead className={tableHeadRightClass}>Raised</TableHead>
                  <TableHead className={tableHeadRightClass}>One-time</TableHead>
                  <TableHead className={tableHeadRightClass}>Recurring</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewForms.map((f) => (
                  <TableRow key={f.formId} className="hover:bg-muted/50">
                    <TableCell className="h-11 px-4 py-0 font-medium">{f.formName}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums text-muted-foreground">
                      {f.goalAmount === null || f.goalAmount === undefined || Number(f.goalAmount) <= 0
                        ? "No goal set"
                        : formatCurrency(f.goalAmount, currency)}
                    </TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">{Number(f.donations || 0).toLocaleString()}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">{Number(f.donors || 0).toLocaleString()}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right font-semibold tabular-nums">{formatCurrency(f.committed, currency)}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums text-muted-foreground">{formatCurrency(f.oneTimeAmount, currency)}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums text-muted-foreground">{formatCurrency(f.recurringAmount, currency)}</TableCell>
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
