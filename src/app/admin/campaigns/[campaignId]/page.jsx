"use client";

import { useEffect, useMemo, useRef, useState, use as usePromise } from "react";
import { useRouter } from "next/navigation";
import {
  archiveAdminCampaign,
  getAdminCampaignById,
  getAdminCampaignReport,
  publishAdminCampaign,
  restoreAdminCampaign,
  unpublishAdminCampaign,
} from "@/services/admin";
import StatusPill from "../components/StatusPill";
import CampaignUpsertModal from "../components/CampaignUpsertModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import CampaignSummaryCards from "./components/CampaignSummaryCards";
import CampaignGoalChart from "./components/CampaignGoalChart";
import CampaignBreakdownsSection from "./components/CampaignBreakdownsSection";
import CampaignDonorsSection from "./components/CampaignDonorsSection";
import CampaignFormsTab from "./components/CampaignFormsTab";
import CampaignUpdatesTab from "./components/CampaignUpdatesTab";
import TrendChart from "@/app/admin/components/reports/TrendChart";
import FundPerformanceSection from "@/app/admin/components/reports/FundPerformanceSection";
import ThankYouAppealsClient from "@/app/admin/forms/thank-you-appeals/ThankYouAppealsClient";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import { ChevronLeft, Copy } from "lucide-react";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "forms", label: "Forms" },
  { value: "updates", label: "Updates" },
  { value: "thank-you", label: "Thank-you Appeals" },
];

function actionForStatus(status) {
  const s = String(status || "").toLowerCase();
  if (s === "draft") return "publish";
  if (s === "published") return "unpublish";
  if (s === "archived") return "restore";
  return "";
}

const AdminCampaignDetailsPage = ({ params }) => {
  const router = useRouter();
  const toast = useToast();
  const resolvedParams = typeof params?.then === "function" ? usePromise(params) : params;
  const campaignId = String(resolvedParams?.campaignId || "");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [tab, setTab] = useState("overview");
  const tabsRef = useRef(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (TABS.some((item) => item.value === requested)) setTab(requested);
  }, []);

  const status = data?.status;
  const primaryAction = useMemo(() => actionForStatus(status), [status]);

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

  function changeTab(next) {
    setTab(next);
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (next === "overview") sp.delete("tab");
      else sp.set("tab", next);
      const qs = sp.toString();
      router.replace(`${window.location.pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
      requestAnimationFrame(() => {
        const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        tabsRef.current?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "nearest",
        });
      });
    }
  }

  async function copyCampaignId() {
    const id = data?.id || campaignId;
    if (!id) return;
    try {
      await navigator.clipboard.writeText(String(id));
      toast.success("Campaign ID copied");
    } catch {
      toast.error("Copy not supported");
    }
  }

  useEffect(() => {
    if (!campaignId) return;
    let alive = true;
    setLoading(true);
    setError("");
    (async () => {
      try {
        const res = await getAdminCampaignById(campaignId);
        
        if (!alive) return;
        const campaign = res?.data?.data || res?.data?.item || res?.data?.campaign || res?.data || null;
        setData(campaign);
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load campaign.");
        setData(null);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [campaignId, refreshKey]);

  // Report/aggregates load separately so the header renders as soon as the campaign does.
  useEffect(() => {
    if (!campaignId) return;
    let alive = true;
    setReportLoading(true);
    setReportError("");
    (async () => {
      try {
        const res = await getAdminCampaignReport(campaignId);
        if (!alive) return;
        setReport(res?.data || null);
      } catch (e) {
        if (!alive) return;
        setReportError(e?.message || "Failed to load campaign report.");
        setReport(null);
      } finally {
        if (alive) setReportLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [campaignId, refreshKey]);

  async function runAction(action) {
    if (!campaignId) return;
    setActionLoading(true);
    try {
      if (action === "publish") await publishAdminCampaign(campaignId);
      if (action === "unpublish") await unpublishAdminCampaign(campaignId);
      if (action === "archive") await archiveAdminCampaign(campaignId);
      if (action === "restore") await restoreAdminCampaign(campaignId);

      toast.success(
        action === "publish"
          ? "Published"
          : action === "unpublish"
            ? "Unpublished"
            : action === "archive"
              ? "Archived"
              : action === "restore"
                ? "Restored"
                : "Done"
      );
      refresh();
    } catch (e) {
      toast.error(e?.message || "Action failed.");
    } finally {
      setActionLoading(false);
      setConfirmAction("");
    }
  }

  const title = data?.name || "Campaign";
  const subtitle = data?.slug ? `/${data.slug}` : "Campaign details";

  if (loading && !data) {
    return (
      <main className="min-h-full min-w-0 space-y-5 bg-muted/40 p-4 md:p-6">
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="h-28 rounded-xl" />
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="min-h-full min-w-0 space-y-5 bg-muted/40 p-4 md:p-6">
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="min-h-full min-w-0 space-y-5 bg-muted/40 p-4 md:p-6">
      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => router.push("/admin/campaigns")}
          className="-ml-2 gap-1 px-2"
        >
          <ChevronLeft />
          Campaigns
        </Button>
      </div>

      <Card className="hc-animate-fade-up gap-0 py-0 ring-0">
        <CardContent className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="break-words text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">{title}</h1>
              <StatusPill status={status} />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span>Campaign ID</span>
              <TooltipProvider delay={100}>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span className="max-w-[190px] truncate font-mono text-foreground">
                        {data?.id || campaignId}
                      </span>
                    }
                  />
                  <TooltipContent>{data?.id || campaignId}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <button
                type="button"
                onClick={copyCampaignId}
                aria-label="Copy campaign ID"
                className="inline-flex h-9 w-9 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground sm:h-5 sm:w-5"
              >
                <Copy className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:gap-3">
            <Button type="button" variant="outline" onClick={() => setEditOpen(true)} className="max-sm:flex-1">
              Edit
            </Button>

            {primaryAction ? (
              <Button type="button" onClick={() => setConfirmAction(primaryAction)} className="max-sm:flex-1">
                {primaryAction === "publish" ? "Publish" : primaryAction === "unpublish" ? "Unpublish" : "Restore"}
              </Button>
            ) : null}

            {String(status || "").toLowerCase() !== "archived" ? (
              <Button type="button" variant="outline" onClick={() => setConfirmAction("archive")} className="max-sm:flex-1">
                Archive
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {reportError ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{reportError}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs value={tab} onValueChange={changeTab} className="w-full">
        <div ref={tabsRef}>
          <AdminTabBar
            ariaLabel="Campaign sections"
            value={tab}
            onChange={changeTab}
            items={TABS}
          />
        </div>

        <TabsContent value="overview" className="space-y-4 pt-2">
          {reportError ? null : (
            <>
              <CampaignSummaryCards
                data={report}
                loading={reportLoading}
                description={data?.description || ""}
                onManageForms={() => changeTab("forms")}
              />

              <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-2">
                <CampaignGoalChart data={report} loading={reportLoading} />
                <TrendChart
                  series={report?.trend || []}
                  bucket="month"
                  loading={reportLoading}
                  currency={report?.currency || "USD"}
                  flat
                />
              </div>

              {report ? (
                <>
                  <FundPerformanceSection
                    data={{
                      currency: report.currency,
                      total: report.fundsTotal || 0,
                      items: report.funds || [],
                    }}
                    loading={reportLoading}
                    flat
                  />
                  <CampaignBreakdownsSection
                    data={report}
                    loading={reportLoading}
                    onManageForms={() => changeTab("forms")}
                  />
                  <CampaignDonorsSection data={report} loading={reportLoading} />
                </>
              ) : null}
            </>
          )}

        </TabsContent>

        <TabsContent value="forms" className="pt-2">
          <CampaignFormsTab campaignId={campaignId} />
        </TabsContent>

        <TabsContent value="updates" className="pt-2">
          <CampaignUpdatesTab campaignId={campaignId} />
        </TabsContent>

        <TabsContent value="thank-you" className="pt-2">
          <ThankYouAppealsClient embedded />
        </TabsContent>
      </Tabs>

      <CampaignUpsertModal
        open={editOpen}
        mode="edit"
        campaignId={campaignId}
        onClose={() => setEditOpen(false)}
        onSuccess={() => refresh()}
      />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === "publish"
            ? "Publish campaign?"
            : confirmAction === "unpublish"
              ? "Unpublish campaign?"
              : confirmAction === "archive"
                ? "Archive campaign?"
                : "Restore campaign?"
        }
        description={
          confirmAction === "publish"
            ? "This will make the campaign available as published."
            : confirmAction === "unpublish"
              ? "This will move the campaign back from published state."
              : confirmAction === "archive"
                ? "Archived campaigns are removed from active use."
                : "This will restore the campaign from archived state."
        }
        confirmText="Confirm"
        loading={actionLoading}
        onClose={() => setConfirmAction("")}
        onConfirm={() => runAction(confirmAction)}
      />
    </main>
  );
}
export default AdminCampaignDetailsPage;