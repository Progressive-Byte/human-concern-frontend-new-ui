"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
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

const FLAG_LABELS = [
  { key: "showProgressBar", label: "Show progress bar" },
  { key: "showStartEndDates", label: "Show days left" },
  { key: "showAmountRaised", label: "Show amount raised" },
  { key: "showTargetAmount", label: "Show target amount" },
  { key: "showDonorCount", label: "Show donor count" },
];

function Pill({ on }) {
  return (
    <Badge
      variant="outline"
      className={on ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-border bg-muted text-muted-foreground"}
    >
      {on ? "On" : "Off"}
    </Badge>
  );
}

/** Read-only view of the public display switches. Editing happens in the form wizard. */
const CampaignPublicDisplaySection = ({ data, loading }) => {
  const rows = Array.isArray(data?.display) ? data.display : [];

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Public display</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          What each form shows on its public campaign page. These are display settings only — the figures
          above always show the real numbers. Edit them in the form&apos;s <strong>Goals &amp; Dates</strong> step.
        </p>
      </div>

      <Card className="gap-0 overflow-hidden p-0">
        {loading ? (
          <div className="space-y-3 px-5 py-4">
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <Empty className="px-5 py-8">
            <EmptyTitle>This campaign has no forms yet.</EmptyTitle>
          </Empty>
        ) : (
          <div className="hc-table-scroll">
            <Table containerClassName="overflow-visible" className="min-w-[720px]">
              <TableHeader>
                <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                  <TableHead className="px-5">Form</TableHead>
                  {FLAG_LABELS.map((f) => (
                    <TableHead key={f.key}>{f.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.formId}>
                    <TableCell className="px-5 py-3">
                      <div className="font-semibold">{r.formName}</div>
                      <div className="text-xs text-muted-foreground">{r.status}</div>
                    </TableCell>
                    {FLAG_LABELS.map((f) => (
                      <TableCell key={f.key} className="py-3">
                        <Pill on={r[f.key] !== false} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {data?.campaign?.id ? (
          <div className="border-t px-5 py-3 text-xs">
            <Link
              href={`/admin/forms?campaignId=${data.campaign.id}`}
              className={buttonVariants({ variant: "link", className: "h-auto p-0 text-xs" })}
            >
              Open this campaign&apos;s forms
            </Link>
          </div>
        ) : null}
      </Card>
    </section>
  );
};

export default CampaignPublicDisplaySection;
