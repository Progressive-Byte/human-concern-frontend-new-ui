"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { formatCurrency } from "@/utils/helpers";
import ProgressBar from "@/app/admin/components/ProgressBar";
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
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-5 pt-4 pb-1">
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
  const [expandedForms, setExpandedForms] = useState({});
  const currency = data?.currency || "USD";
  const addons = Array.isArray(data?.addons) ? data.addons : [];
  const forms = Array.isArray(data?.forms) ? data.forms : [];
  const previewForms = forms.slice(0, 5);

  function toggleForm(key) {
    setExpandedForms((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-4">
      <Panel
        title="Add-ons"
        subtitle="Selected through this campaign's forms."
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
        subtitle={forms.length > previewForms.length ? `Top ${previewForms.length} of ${forms.length} by raised.` : "Forms in this campaign."}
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
              {previewForms.map((f, index) => {
                const key = f.formId || index;
                const hasGoal = Number(f.goalAmount) > 0;
                const percent = hasGoal
                  ? Math.min(100, Math.round((Number(f.committed || 0) / Number(f.goalAmount)) * 100))
                  : 0;
                const amountsOpen = Boolean(expandedForms[key]);
                return (
                  <div key={key} className="space-y-2 px-5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 break-words font-medium text-foreground">{f.formName}</div>
                      <div className="shrink-0 text-right font-semibold tabular-nums text-foreground">
                        {formatCurrency(f.committed, currency)}
                      </div>
                    </div>

                    {hasGoal ? (
                      <div>
                        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                          <span>Goal: {formatCurrency(f.goalAmount, currency)}</span>
                          <span className="shrink-0 tabular-nums">{percent}%</span>
                        </div>
                        <ProgressBar value={percent} className="mt-1" />
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span>{Number(f.donations || 0).toLocaleString()} donations</span>
                      <span aria-hidden="true">·</span>
                      <span>{Number(f.donors || 0).toLocaleString()} donors</span>
                    </div>

                    <button
                      type="button"
                      aria-expanded={amountsOpen}
                      onClick={() => toggleForm(key)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    >
                      {amountsOpen ? "Hide amounts" : "Show amounts"}
                      <ChevronDown
                        className={`size-3.5 transition-transform ${amountsOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>

                    {amountsOpen ? (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>One-time: <span className="text-foreground">{formatCurrency(f.oneTimeAmount, currency)}</span></span>
                        <span>Recurring: <span className="text-foreground">{formatCurrency(f.recurringAmount, currency)}</span></span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <div className="hidden sm:block">
              <Table containerClassName="hc-table-scroll" className="min-w-[640px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={tableHeadClass}>Form</TableHead>
                    <TableHead className={tableHeadRightClass}>Goal</TableHead>
                    <TableHead className={tableHeadRightClass}>Donations</TableHead>
                    <TableHead className={tableHeadRightClass}>Donors</TableHead>
                    <TableHead className={tableHeadRightClass}>Raised</TableHead>
                    <TableHead className={tableHeadRightClass}>Split</TableHead>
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
                      <TableCell className="h-11 px-4 py-0 text-right text-xs tabular-nums text-muted-foreground">
                        <div>One-time {formatCurrency(f.oneTimeAmount, currency)}</div>
                        <div>Recurring {formatCurrency(f.recurringAmount, currency)}</div>
                      </TableCell>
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
