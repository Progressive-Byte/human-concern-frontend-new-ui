"use client";

import { formatCurrency } from "@/utils/helpers";
import { tableHeadClass, tableHeadRightClass } from "@/app/admin/components/AdminTableParts";
import { Button } from "@/components/ui/button";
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
      <CardHeader className="flex flex-col gap-2 px-5 pt-4 pb-1 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          {subtitle ? <CardDescription className="text-xs">{subtitle}</CardDescription> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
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
          <>
            <div className="divide-y divide-border sm:hidden">
              {addons.map((a, i) => (
                <div key={a.addOnId || i} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="break-words font-medium text-foreground">{a.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {Number(a.selections || 0).toLocaleString()} selections
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-semibold tabular-nums text-foreground">
                      {formatCurrency(a.amount, currency)}
                    </div>
                    <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {a.percentOfCampaign}% of campaign
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden sm:block">
              <Table containerClassName="hc-table-scroll" className="min-w-[560px]">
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
          </>
        )}
      </Panel>

      <Panel
        title="Forms"
        subtitle={forms.length > previewForms.length ? `Top ${previewForms.length} of ${forms.length} forms by raised.` : "Forms in this campaign."}
        loading={loading}
        action={
          onManageForms ? (
            <Button type="button" variant="secondary" size="sm" onClick={onManageForms} className="h-8">
              Manage forms
            </Button>
          ) : null
        }
      >
        {forms.length === 0 ? (
          <EmptyState>No forms in this campaign yet.</EmptyState>
        ) : (
          <>
            <div className="divide-y divide-border sm:hidden">
              {previewForms.map((f) => {
                const goalLabel =
                  f.goalAmount === null || f.goalAmount === undefined || Number(f.goalAmount) <= 0
                    ? "No goal set"
                    : formatCurrency(f.goalAmount, currency);
                return (
                  <div key={f.formId} className="space-y-2 px-5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 break-words font-medium text-foreground">{f.formName}</div>
                      <div className="shrink-0 text-right font-semibold tabular-nums text-foreground">
                        {formatCurrency(f.committed, currency)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>Goal: <strong className="font-medium text-foreground">{goalLabel}</strong></span>
                      <span>Donations: <strong className="font-medium text-foreground">{Number(f.donations || 0).toLocaleString()}</strong></span>
                      <span>Donors: <strong className="font-medium text-foreground">{Number(f.donors || 0).toLocaleString()}</strong></span>
                      <span>One-time: <strong className="font-medium text-foreground">{formatCurrency(f.oneTimeAmount, currency)}</strong></span>
                      <span>Recurring: <strong className="font-medium text-foreground">{formatCurrency(f.recurringAmount, currency)}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="hidden sm:block">
              <Table containerClassName="hc-table-scroll" className="min-w-[760px]">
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
          </>
        )}
      </Panel>
    </div>
  );
};

export default CampaignBreakdownsSection;
