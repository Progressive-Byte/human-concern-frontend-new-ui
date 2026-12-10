"use client";

import { useRouter } from "next/navigation";
import { formatCurrency } from "@/utils/helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ProgressBar from "@/app/admin/components/ProgressBar";
import StatusPill from "./StatusPill";
import FormsPagination from "./FormsPagination";
import FormRowActions from "./FormRowActions";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function SkeletonRows() {
  return (
    <div className="space-y-3 px-5 py-4">
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
    </div>
  );
}

function safeDisplayName(item) {
  return item?.basics?.public?.displayName || item?.public?.displayName || item?.name || "—";
}

function getCampaignType(item) {
  return String(item?.basics?.public?.campaignType || item?.public?.campaignType || "").trim().toLowerCase();
}

function getFeatured(item) {
  return Boolean(item?.basics?.public?.featured || item?.public?.featured);
}

function labelCampaignType(value) {
  if (value === "ongoing") return "Ongoing";
  if (value === "seasonal") return "Seasonal";
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "—";
}

function getFormKind(item) {
  // Rows saved before the field existed have no value and behave as complex.
  return item?.formKind === "simple" ? "simple" : "complex";
}

function computeCompletionPercent(item) {
  const sections = item?.sectionsCompleted || {};
  // A simple form only has three things to fill in: name, amounts and purposes.
  const keys =
    getFormKind(item) === "simple"
      ? ["basics", "goalsDates", "causes"]
      : ["basics", "goalsDates", "causes", "objectives", "addons", "media"];

  const total = keys.length;
  const filled = keys.filter((k) => Boolean(sections?.[k])).length;
  return Math.round((filled / total) * 100);
}

const FormsTable = ({ items, loading, pagination, campaignIdFilter = "", onPrevPage, onNextPage, onRefresh }) => {
  const rows = Array.isArray(items) ? items : [];
  const router = useRouter();

  /*
    Opening the form from its name is what an admin reaches for first. It goes to the same editor
    the row's Edit action uses: the simple editor for a simple form, the wizard otherwise.
  */
  function openForm(item) {
    const id = item?.id || item?.formId || item?._id;
    if (!id) return;
    const cid = String(item?.campaignId || item?.campaign?._id || item?.campaign?.id || campaignIdFilter || "").trim();
    if (!cid) return;

    if (getFormKind(item) === "simple") {
      router.push(`/admin/forms/simple/new?campaignId=${encodeURIComponent(cid)}&formId=${encodeURIComponent(String(id))}`);
      return;
    }
    router.push(`/admin/forms/new?step=basics&campaignId=${encodeURIComponent(cid)}&formId=${encodeURIComponent(String(id))}`);
  }

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Forms</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">No forms found</div>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[1450px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Form</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead>Raised</TableHead>
                <TableHead>Complete</TableHead>
                <TableHead>Cause Code</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => {
                const id = item?.id || item?.formId || item?._id;
                const fundCode = item?.basics?.internal?.fundCode || item?.internal?.fundCode || "—";
                const designation = item?.basics?.internal?.designation || item?.internal?.designation || "—";
                const status = item?.status || "draft";
                const campaignType = getCampaignType(item);
                const featured = getFeatured(item);
                const formKind = getFormKind(item);
                const completion = computeCompletionPercent(item);
                const publishedAt = item?.publishedAt;

                return (
                  <TableRow key={id || safeDisplayName(item)}>
                    <TableCell className="px-5 py-4 align-top">
                      <Button
                        variant="link"
                        onClick={() => openForm(item)}
                        title="Open this form"
                        className="h-auto justify-start p-0 font-medium"
                      >
                        {safeDisplayName(item)}
                      </Button>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {formKind === "simple"
                          ? "Amounts and purposes"
                          : `${labelCampaignType(campaignType)} • ${featured ? "Featured" : "Not featured"}`}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      <div className="flex flex-col items-start gap-2">
                        <StatusPill status={status} />
                        {status === "published" && item?.hasSimpleDraft ? (
                          <Badge
                            variant="outline"
                            title="The published version is live. A newer draft is saved but not published."
                            className="border-amber-200 bg-amber-50 text-amber-700"
                          >
                            <span className="mr-1 h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Unpublished changes
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      <Badge variant="secondary">{formKind === "simple" ? "Simple" : "Complex"}</Badge>
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      {item?.goalAmount === null || item?.goalAmount === undefined || Number(item.goalAmount) <= 0 ? (
                        <span className="text-muted-foreground">No target set</span>
                      ) : (
                        formatCurrency(item.goalAmount, item?.currency || "USD")
                      )}
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      {formatCurrency(item?.raisedAmount || 0, item?.currency || "USD")}
                    </TableCell>

                    <TableCell className="py-4 align-top">
                      <div className="flex items-center gap-3">
                        <ProgressBar value={completion} className="w-[110px]" />
                        <div className="text-xs font-semibold text-foreground">{completion}%</div>
                      </div>
                    </TableCell>

                    <TableCell className="py-4 align-top">{String(fundCode)}</TableCell>
                    <TableCell className="py-4 align-top">{String(designation)}</TableCell>
                    <TableCell className="py-4 align-top">{formatDateTime(publishedAt)}</TableCell>

                    <TableCell className="py-4 pr-5 align-top text-right">
                      <FormRowActions item={item} onRefresh={onRefresh} campaignIdFilter={campaignIdFilter} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <FormsPagination pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
    </Card>
  );
}
export default FormsTable;
