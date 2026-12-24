"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import ConfirmDialog from "./ConfirmDialog";
import { useToast } from "./ToastProvider";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  archiveAdminCampaign,
  publishAdminCampaign,
  restoreAdminCampaign,
  unpublishAdminCampaign,
} from "@/services/admin";

function buildMenu(status, showView = true) {
  const s = String(status || "").toLowerCase();
  const items = showView
    ? [{ key: "view", label: "View" }, { key: "edit", label: "Edit" }]
    : [{ key: "edit", label: "Edit" }];

  if (s === "draft") items.push({ key: "publish", label: "Publish" }, { key: "archive", label: "Archive" });
  if (s === "published") items.push({ key: "unpublish", label: "Unpublish" }, { key: "archive", label: "Archive" });
  if (s === "archived") items.push({ key: "restore", label: "Restore" });

  return items;
}

function getConfirmCopy(action) {
  if (action === "publish") return { title: "Publish campaign?", description: "This will make the campaign available as published." };
  if (action === "unpublish") return { title: "Unpublish campaign?", description: "This will move the campaign back from published state." };
  if (action === "archive") return { title: "Archive campaign?", description: "Archived campaigns are removed from active use." };
  if (action === "restore") return { title: "Restore campaign?", description: "This will restore the campaign from archived state." };
  return { title: "Confirm action", description: "" };
}

const CampaignRowActions = ({ item, onEdit, onRefresh, showView = true }) => {
  const router = useRouter();
  const toast = useToast();

  const [confirmAction, setConfirmAction] = useState("");
  const [loading, setLoading] = useState(false);

  const menu = useMemo(() => buildMenu(item?.status, showView), [item?.status, showView]);

  async function runAction(action) {
    const id = item?.id;
    if (!id) return;

    setLoading(true);
    try {
      if (action === "publish") await publishAdminCampaign(id);
      if (action === "unpublish") await unpublishAdminCampaign(id);
      if (action === "archive") await archiveAdminCampaign(id);
      if (action === "restore") await restoreAdminCampaign(id);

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
      onRefresh?.();
    } catch (e) {
      const msg = e?.message || "Action failed.";
      toast.error(msg);
    } finally {
      setLoading(false);
      setConfirmAction("");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${item?.name || "campaign"}`}
          className={buttonVariants({
            variant: "ghost",
            size: "icon-sm",
            className: "size-7 text-muted-foreground",
          })}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          {menu.map((m) => (
            <DropdownMenuItem
              key={m.key}
              onClick={() => {
                if (m.key === "edit") onEdit?.(item?.id);
                else if (m.key === "view") router.push(`/admin/campaigns/${item?.id}`);
                else setConfirmAction(m.key);
              }}
            >
              {m.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={getConfirmCopy(confirmAction).title}
        description={getConfirmCopy(confirmAction).description}
        confirmText="Confirm"
        loading={loading}
        onClose={() => setConfirmAction("")}
        onConfirm={() => runAction(confirmAction)}
      />
    </>
  );
}
export default CampaignRowActions;
