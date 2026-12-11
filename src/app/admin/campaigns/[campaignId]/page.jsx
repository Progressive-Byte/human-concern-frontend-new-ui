"use client";

import { useEffect, useMemo, useState, use as usePromise } from "react";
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
import CampaignPublicDisplaySection from "./components/CampaignPublicDisplaySection";
import CampaignDonorsSection from "./components/CampaignDonorsSection";
import CampaignFormsTab from "./components/CampaignFormsTab";
import TrendChart from "@/app/admin/components/reports/TrendChart";
import FundPerformanceSection from "@/app/admin/components/reports/FundPerformanceSection";
import ThankYouAppealsClient from "@/app/admin/forms/thank-you-appeals/ThankYouAppealsClient";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft } from "lucide-react";

const TAB_TRIGGER_CLASS =
  "h-auto flex-none -mb-px rounded-none border-b-2 border-transparent bg-transparent px-0 pb-2.5 pt-0 text-sm font-medium text-muted-foreground shadow-none transition-colors hover:text-foreground/70 data-active:border-b-foreground data-active:bg-transparent data-active:text-foreground dark:data-active:bg-transparent after:hidden";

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
  const [refreshKey, setRefreshKey] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [tab, setTab] = useState("overview");

  const status = data?.status;
  const primaryAction = useMemo(() => actionForStatus(status), [status]);

  function refresh() {
    setRefreshKey((v) => v + 1);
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
    (async () => {
      try {
        const res = await getAdminCampaignReport(campaignId);
        if (!alive) return;
        setReport(res?.data || null);
      } catch {
        if (!alive) return;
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

  return (
    <main className="min-w-0 p-4 md:p-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/admin/campaigns")}
            className="mb-3 gap-2"
          >
            <ChevronLeft />
            Back
          </Button>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="truncate text-2xl font-semibold leading-tight text-foreground">{title}</h1>
            <StatusPill status={status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
            Edit
          </Button>

          {primaryAction ? (
            <Button type="button" onClick={() => setConfirmAction(primaryAction)}>
              {primaryAction === "publish" ? "Publish" : primaryAction === "unpublish" ? "Unpublish" : "Restore"}
            </Button>
          ) : null}

          {String(status || "").toLowerCase() !== "archived" ? (
            <Button type="button" variant="outline" onClick={() => setConfirmAction("archive")}>
              Archive
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList
          variant="line"
          className="group-data-horizontal/tabs:h-auto w-full flex-wrap justify-start gap-x-6 gap-y-2 rounded-none border-b border-border bg-transparent p-0"
        >
          <TabsTrigger value="overview" className={TAB_TRIGGER_CLASS}>
            Overview
          </TabsTrigger>
          <TabsTrigger value="details" className={TAB_TRIGGER_CLASS}>
            Details
          </TabsTrigger>
          <TabsTrigger value="forms" className={TAB_TRIGGER_CLASS}>
            Forms
          </TabsTrigger>
          <TabsTrigger value="thank-you" className={TAB_TRIGGER_CLASS}>
            Thank-you Appeals
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 pt-2">
          <CampaignSummaryCards data={report} loading={reportLoading} />
          <CampaignGoalChart data={report} loading={reportLoading} />

          {report ? (
            <>
              <TrendChart series={report.trend || []} bucket="month" />

              <FundPerformanceSection
                data={{
                  currency: report.currency,
                  total: report.fundsTotal || 0,
                  items: report.funds || [],
                }}
                loading={reportLoading}
              />

              <CampaignBreakdownsSection data={report} loading={reportLoading} />
              <CampaignPublicDisplaySection data={report} loading={reportLoading} />
              <CampaignDonorsSection data={report} loading={reportLoading} />
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="details" className="space-y-6 pt-2">
          <Card className="gap-0 p-5">
            <h2 className="mb-4 text-base font-semibold text-foreground">Campaign details</h2>

            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-6 w-1/3 rounded-lg" />
                <Skeleton className="h-6 w-1/2 rounded-lg" />
                <Skeleton className="h-28 rounded-lg" />
              </div>
            ) : data ? (
              <div className="space-y-4 text-sm text-foreground">
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Campaign ID</div>
                  <div className="mt-1 break-all font-medium">{data?.id || campaignId}</div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">Name</div>
                    <div className="mt-1 font-medium">{data?.name || "—"}</div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">Slug</div>
                    <div className="mt-1 font-medium">{data?.slug || "—"}</div>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Description</div>
                  <div className="mt-1 whitespace-pre-wrap text-foreground">{data?.description || "—"}</div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-muted-foreground">Campaign not found</div>
            )}
          </Card>

          {report ? (
            <Card className="gap-0 p-5">
              <h2 className="mb-4 text-base font-semibold text-foreground">Campaign overview</h2>
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Type</dt>
                  <dd className="mt-1 font-medium">
                    {(report.campaign?.types || []).length ? report.campaign.types.join(", ") : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Status</dt>
                  <dd className="mt-1 font-medium">{report.campaign?.status || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Start</dt>
                  <dd className="mt-1 font-medium">
                    {report.campaign?.startAt ? new Date(report.campaign.startAt).toLocaleDateString() : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">End</dt>
                  <dd className="mt-1 font-medium">
                    {report.campaign?.endAt ? new Date(report.campaign.endAt).toLocaleDateString() : "Ongoing"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Forms</dt>
                  <dd className="mt-1 flex items-center gap-2 font-medium">
                    {Number(report.campaign?.formCount || 0)}
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0 text-xs"
                      onClick={() => setTab("forms")}
                    >
                      Manage
                    </Button>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Active subscriptions</dt>
                  <dd className="mt-1 font-medium">{Number(report.summary?.activeSubscriptions || 0)}</dd>
                </div>
              </dl>
            </Card>
          ) : reportLoading ? (
            <Card className="gap-0 p-5">
              <Skeleton className="h-32 rounded-lg" />
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="forms" className="pt-2">
          <CampaignFormsTab campaignId={campaignId} />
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