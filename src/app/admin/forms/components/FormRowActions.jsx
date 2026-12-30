"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { archiveAdminForm, publishAdminForm, restoreAdminForm, unpublishAdminForm } from "@/services/admin";
import { hcusaSiteUrl, home } from "@/utils/constants";
import QrCodeDialog from "./QrCodeDialog";

function buildMenu(status, formKind) {
  const s = String(status || "").toLowerCase();
  const items = [];

  items.push({ key: "edit", label: "Edit" });
  // The public link only resolves once the form is published. A simple form opens on the HCUSA
  // site's standalone page; a complex one on this platform's own campaign page.
  items.push({ key: "copyUrl", label: "Copy Form URL", disabled: s !== "published" });
  items.push({ key: "qrCode", label: "QR Code", disabled: s !== "published" });
  // Only a simple form has an embed page; the complex wizard is not built to sit in an iframe.
  if (formKind === "simple") {
    items.push({ key: "embed", label: "Embed Code", disabled: s !== "published" });
  }
  if (s === "draft") items.push({ key: "publish", label: "Publish" }, { key: "archive", label: "Archive" });
  if (s === "published") items.push({ key: "unpublish", label: "Move to Draft" }, { key: "archive", label: "Archive" });
  if (s === "archived") items.push({ key: "restore", label: "Restore" });

  return items;
}

function getConfirmCopy(action) {
  if (action === "publish") return { title: "Publish form?", description: "This will make the form available as published." };
  if (action === "unpublish") return { title: "Move to draft?", description: "This will move the form back to draft state." };
  if (action === "archive") return { title: "Archive form?", description: "Archived forms are removed from active use." };
  if (action === "restore") return { title: "Restore form?", description: "This will restore the form from archived state." };
  return { title: "Confirm action", description: "" };
}

const FormRowActions = ({ item, onRefresh, campaignIdFilter = "" }) => {
  const router = useRouter();
  const toast = useToast();

  const [confirmAction, setConfirmAction] = useState("");
  const [embedOpen, setEmbedOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const id = item?.id || item?.formId || item?._id;
  const campaignId = item?.campaignId || item?.campaign?._id || item?.campaign?.id || campaignIdFilter;
  // Rows saved before the field existed have no value and behave as complex.
  const formKind = item?.formKind === "simple" ? "simple" : "complex";
  const menu = useMemo(() => buildMenu(item?.status, formKind), [item?.status, formKind]);

  /**
   * Public link for this specific donation form.
   *
   * A complex form lives on this platform's own site: {home}/{slug}/1. The link carries no
   * settings — the form reads any query parameters it understands on its own, so an integrator
   * can append them by hand.
   * A simple form is drawn by the HCUSA site, on its standalone page: {hcusaSiteUrl}/donate/form.
   * `siteUrl` is the API and would be wrong for both.
   */
  function buildFormUrl() {
    const slug = String(item?.slug || "").trim();
    if (!slug) return "";

    return formKind === "simple"
      ? `${hcusaSiteUrl}/donate/form?slug=${encodeURIComponent(slug)}`
      : `${home}/${encodeURIComponent(slug)}/1`;
  }

  async function copyFormUrl() {
    const url = buildFormUrl();
    if (!url) {
      toast.error("This form has no public link yet.");
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Form URL copied");
    } catch {
      window.prompt("Copy this form URL", url);
    }
  }

  /**
   * The snippet a site owner pastes into WordPress or any other page.
   *
   * It is an iframe of the embed page, so the form keeps running on the HCUSA site: the same
   * fields, the same card step, and the same payment call to the donation platform. A widget
   * script would have to ship all of that again.
   */
  function buildEmbedCode() {
    const slug = String(item?.slug || "").trim();
    if (!slug) return "";

    const url = `${hcusaSiteUrl}/donate/embed`;

    /*
      The script copies the host page's UTM parameters into the iframe URL. The iframe is a
      separate page, so it cannot read the parent page's query string on its own.
    */
    return `<script>
(function () {
  var keys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "gclid", "fbclid", "msclkid", "ttclid"];
  var params = new URLSearchParams(window.location.search);
  var query = new URLSearchParams({ slug: ${JSON.stringify(slug)} });
  keys.forEach(function (key) {
    var value = params.get(key);
    if (value) query.set(key, value);
  });
  var frame = document.createElement("iframe");
  frame.src = ${JSON.stringify(url)} + "?" + query.toString();
  frame.title = "Donation form";
  frame.loading = "lazy";
  frame.style.cssText = "width:100%;max-width:480px;height:900px;border:0;display:block;margin:0 auto;";
  var script = document.currentScript;
  if (script && script.parentNode) script.parentNode.insertBefore(frame, script);
  else document.body.appendChild(frame);
})();
</script>`;
  }

  async function copyEmbedCode() {
    const code = buildEmbedCode();

    if (!code) {
      toast.error("This form has no public link yet.");
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      toast.success("Embed code copied");
    } catch {
      window.prompt("Copy this embed code", code);
    }
  }

  async function runAction(action) {
    if (!id) return;
    setLoading(true);
    try {
      if (action === "publish") await publishAdminForm(id);
      if (action === "unpublish") await unpublishAdminForm(id);
      if (action === "archive") await archiveAdminForm(id);
      if (action === "restore") await restoreAdminForm(id);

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
      toast.error(e?.message || "Action failed.");
    } finally {
      setLoading(false);
      setConfirmAction("");
    }
  }

  if (!id) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Row actions"
          className={buttonVariants({
            variant: "ghost",
            size: "icon",
            className: "size-9 text-muted-foreground sm:size-8",
          })}
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          {menu.map((m) => (
            <DropdownMenuItem
              key={m.key}
              disabled={Boolean(m.disabled)}
              title={m.disabled ? "Publish this form first" : undefined}
              onClick={() => {
                if (m.disabled) return;
                if (m.key === "edit") {
                  const cid = String(campaignId || "").trim();
                  if (!cid) {
                    toast.error("Missing campaignId for this form");
                    return;
                  }
                  if (formKind === "simple") {
                    router.push(
                      `/admin/forms/${encodeURIComponent(String(id))}?campaignId=${encodeURIComponent(cid)}&formId=${encodeURIComponent(String(id))}&formKind=simple&tab=edit`
                    );
                    return;
                  }
                  router.push(
                    `/admin/forms/${encodeURIComponent(String(id))}?campaignId=${encodeURIComponent(cid)}&formId=${encodeURIComponent(String(id))}&formKind=complex&tab=edit`
                  );
                  return;
                }
                if (m.key === "copyUrl") {
                  copyFormUrl();
                  return;
                }
                if (m.key === "qrCode") {
                  if (buildFormUrl()) setQrOpen(true);
                  else toast.error("This form has no public link yet.");
                  return;
                }
                if (m.key === "embed") {
                  setEmbedOpen(true);
                  return;
                }
                setConfirmAction(m.key);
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

      {qrOpen ? (
        <QrCodeDialog
          formUrl={buildFormUrl()}
          formName={item?.basics?.public?.displayName || item?.public?.displayName || item?.name || "Donate"}
          slug={String(item?.slug || "").trim()}
          onClose={() => setQrOpen(false)}
        />
      ) : null}

      <Dialog open={embedOpen} onOpenChange={setEmbedOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Embed Code</DialogTitle>
            <DialogDescription>
              Paste this into a WordPress page or any other site. It passes the page&apos;s UTM
              parameters into the form. Change the height if the form is cut off.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            readOnly
            rows={5}
            value={buildEmbedCode()}
            onFocus={(e) => e.target.select()}
            className="font-mono text-xs leading-relaxed"
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEmbedOpen(false)}>
              Close
            </Button>
            <Button type="button" onClick={copyEmbedCode}>
              Copy
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
export default FormRowActions;
