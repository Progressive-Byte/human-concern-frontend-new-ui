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
import CampaignSummaryCards, { Stat } from "./components/CampaignSummaryCards";
import CampaignGoalChart from "./components/CampaignGoalChart";
import CampaignBreakdownsSection from "./components/CampaignBreakdownsSection";
import CampaignDonorsSection from "./components/CampaignDonorsSection";
import CampaignFormsTab from "./components/CampaignFormsTab";
import TrendChart from "@/app/admin/components/reports/TrendChart";
import FundPerformanceSection from "@/app/admin/components/reports/FundPerformanceSection";
import ThankYouAppealsClient from "@/app/admin/forms/thank-you-appeals/ThankYouAppealsClient";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import { ChevronLeft } from "lucide-react";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "forms", label: "Forms" },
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
  const [refreshKey, setRefreshKey] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (["overview", "forms", "thank-you"].includes(requested)) setTab(requested);
  }, []);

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
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/campaigns")}
          className="gap-2"
        >
          <ChevronLeft />
          Back
        </Button>
      </div>

      <Card className="hc-animate-fade-up">
        <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="truncate text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">{title}</h1>
              <StatusPill status={status} />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>

            <p className="mt-2 text-xs text-muted-foreground">
              Campaign ID: <span className="break-all font-medium text-foreground">{data?.id || campaignId}</span>
            </p>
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
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <AdminTabBar
          ariaLabel="Campaign sections"
          value={tab}
          onChange={setTab}
          items={TABS}
        />

        <TabsContent value="overview" className="space-y-4 pt-2">
          <CampaignSummaryCards
            data={report}
            loading={reportLoading}
            extra={
              report ? (
                <>
                  <Stat
                    label="Start"
                    value={report.campaign?.startAt ? new Date(report.campaign.startAt).toLocaleDateString() : "—"}
                  />
                  <Stat
                    label="End"
                    value={report.campaign?.endAt ? new Date(report.campaign.endAt).toLocaleDateString() : "Ongoing"}
                  />
                  <Stat
                    label="Forms"
                    value={Number(report.campaign?.formCount || 0)}
                    sub={
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs"
                        onClick={() => setTab("forms")}
                      >
                        Manage
                      </Button>
                    }
                  />
                  <Stat
                    label="Active subscriptions"
                    value={Number(report.summary?.activeSubscriptions || 0)}
                  />
                </>
              ) : null
            }
          />

          {data?.description ? (
            <Card className="gap-0 overflow-hidden p-0">
              <CardHeader className="px-5 py-3.5">
                <CardTitle className="text-base">Description</CardTitle>
              </CardHeader>
              <div className="border-t" />
              <CardContent className="px-5 py-4">
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">{data.description}</p>
              </CardContent>
            </Card>
          ) : null}

          <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-2">
            <CampaignGoalChart data={report} loading={reportLoading} />
            <TrendChart series={report?.trend || []} bucket="month" loading={reportLoading} />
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
              />

              <CampaignBreakdownsSection data={report} loading={reportLoading} />
              <CampaignDonorsSection data={report} loading={reportLoading} />
            </>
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