"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import StatusPill from "@/app/admin/campaigns/components/StatusPill";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  deleteAdminCampaignUpdate,
  getAdminCampaignForms,
  getAdminCampaignUpdates,
  publishAdminCampaignUpdate,
  unpublishAdminCampaignUpdate,
} from "@/services/admin";
import { adminHasPermission } from "@/utils/adminPermissions";
import { siteUrl } from "@/utils/constants";
import { stripHtml } from "@/utils/richText";
import CampaignUpdateDialog from "./CampaignUpdateDialog";

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** News posts of one campaign. Published ones show on the public form pages. */
const CampaignUpdatesTab = ({ campaignId }) => {
  const toast = useToast();
  const { admin } = useAdminAuth();
  const canWrite = adminHasPermission(admin, "campaigns.write");
  const canPublish = adminHasPermission(admin, "campaigns.publish");

  const [items, setItems] = useState(null);
  const [forms, setForms] = useState([]);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  // null = closed, { item: null } = new update, { item } = edit
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([getAdminCampaignUpdates(campaignId), getAdminCampaignForms(campaignId)])
      .then(([updatesRes, formsRes]) => {
        if (!alive) return;
        setError("");
        setItems(updatesRes?.data?.items || []);
        setForms(
          (formsRes?.data?.items || [])
            .filter((form) => form.formKind !== "simple")
            .map((form) => ({ id: String(form.id || form._id), name: form.basics?.public?.displayName || form.name })),
        );
      })
      .catch((err) => alive && setError(err?.message || "Could not load the updates."));
    return () => {
      alive = false;
    };
  }, [campaignId, refreshKey]);

  const refresh = () => setRefreshKey((key) => key + 1);

  async function run(action, message) {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      refresh();
    } catch (err) {
      toast.error(err?.message || "Action failed.");
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  function describeForms(formIds) {
    if (!formIds?.length) return "All forms";
    const names = formIds.map((id) => forms.find((form) => form.id === id)?.name).filter(Boolean);
    return names.length ? names.join(", ") : "Forms that no longer exist";
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Tell donors what their money did. The newest update shows first.</p>
        {canWrite ? (
          <Button type="button" disabled={!items} onClick={() => setEditor({ item: null })}>
            <Plus />
            New update
          </Button>
        ) : null}
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>Retry</Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {!items && !error ? <Skeleton className="h-28 rounded-xl" /> : null}

      {items?.length === 0 ? (
        <Card className="ring-0">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No updates yet. Donors do not see the Updates tab until you publish one.
          </CardContent>
        </Card>
      ) : null}

      {items?.map((item) => (
        <Card key={item.id} className="py-0 ring-0">
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
            {item.imagePath ? (
              <img
                src={`${siteUrl}${item.imagePath}`}
                alt=""
                loading="lazy"
                className="h-20 w-full shrink-0 rounded-lg border object-cover sm:w-28"
              />
            ) : null}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 break-words text-sm font-semibold text-foreground">{item.title}</h3>
                <StatusPill status={item.status} />
              </div>
              <p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">{stripHtml(item.body)}</p>
              <p className="mt-2 break-words text-xs text-muted-foreground">
                {item.publishedAt ? formatDate(item.publishedAt) : "Not published yet"} · {describeForms(item.formIds)}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              {canPublish ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    item.status === "published"
                      ? run(() => unpublishAdminCampaignUpdate(campaignId, item.id), "Moved to draft")
                      : run(() => publishAdminCampaignUpdate(campaignId, item.id), "Update published")
                  }
                >
                  {item.status === "published" ? "Move to draft" : "Publish"}
                </Button>
              ) : null}
              {canWrite ? (
                <>
                  <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setEditor({ item })}>
                    Edit
                  </Button>
                  <Button type="button" variant="destructive" size="sm" disabled={busy} onClick={() => setDeleting(item)}>
                    Delete
                  </Button>
                </>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ))}

      {editor ? (
        <CampaignUpdateDialog
          campaignId={campaignId}
          item={editor.item}
          forms={forms}
          canPublish={canPublish}
          onClose={() => {
            setEditor(null);
            refresh();
          }}
          onSaved={(message) => {
            setEditor(null);
            toast.success(message);
            refresh();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this update?"
        description="Donors will not see it any more. You cannot undo this."
        confirmText="Delete"
        loading={busy}
        onClose={() => setDeleting(null)}
        onConfirm={() => run(() => deleteAdminCampaignUpdate(campaignId, deleting.id), "Update deleted")}
      />
    </div>
  );
};

export default CampaignUpdatesTab;
