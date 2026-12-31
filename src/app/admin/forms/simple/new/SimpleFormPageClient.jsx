"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import {
  createAdminSimpleForm,
  createAdminSimpleFormPreviewLink,
  discardAdminSimpleForm,
  getAdminFormSimple,
  publishAdminForm,
  updateAdminFormSimple,
} from "@/services/admin";
import { hcusaSiteUrl } from "@/utils/constants";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import FormEditorGuardProvider from "@/app/admin/forms/components/FormEditorGuardProvider";
import StatusPill from "@/app/admin/forms/components/StatusPill";
import SimpleFormEditor from "../components/SimpleFormEditor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY_CONTENT = {
  displayName: "",
  feePercent: null,
  goalAmount: null,
  presets: [],
  monthlyPresets: [],
  defaultAmount: null,
  defaultMonthlyAmount: null,
  causeIds: [],
  allowRecurringDonations: false,
};

// The publish endpoint returns per-section errors for a simple form. Turn them into one readable
// sentence that names each section, so the admin knows where to go.
const SIMPLE_SECTION_LABELS = {
  basics: "Basics",
  goalsDates: "Amounts, fees & currencies",
  causes: "Donation Purposes",
  addons: "Add-ons",
};

function formatSimplePublishError(error) {
  const details = error?.body?.error?.details || error?.body?.details || null;
  const bySection = details?.errorsBySection;
  if (!bySection || typeof bySection !== "object") return "";

  const parts = [];
  for (const [key, value] of Object.entries(bySection)) {
    const list = Array.isArray(value) ? value : value ? [value] : [];
    const messages = list.map((item) => String(item || "").trim()).filter(Boolean);
    if (!messages.length) continue;
    const label = SIMPLE_SECTION_LABELS[key] || key;
    parts.push(`${label} — ${messages.join(" ")}`);
  }
  return parts.length ? `Before publishing, fix: ${parts.join(" ")}` : "";
}

// The simple endpoints answer with { form, content, hasDraft, publishedAt }, where `content` is
// already the saved draft when there is one, otherwise the published values.
function readPayload(res) {
  const body = res?.data?.data || res?.data || res || {};
  const form = body?.form && typeof body.form === "object" ? body.form : {};
  const content = body?.content && typeof body.content === "object" ? body.content : EMPTY_CONTENT;

  return {
    formId: String(form?.id || form?._id || ""),
    status: String(form?.status || ""),
    content,
    hasDraft: Boolean(body?.hasDraft),
    publishedAt: body?.publishedAt || null,
  };
}

function SimpleFormHost({ embedded = false, formIdProp = "", campaignIdProp = "" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();

  const campaignId = campaignIdProp || searchParams.get("campaignId") || "";
  const initialFormId = formIdProp || searchParams.get("formId") || "";

  const [formId, setFormId] = useState(initialFormId);
  const [status, setStatus] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [content, setContent] = useState(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [publishedAt, setPublishedAt] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialFormId));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState("");
  const skipFetchRef = useRef("");

  const applyMeta = useCallback((parsed) => {
    if (parsed.formId) setFormId(parsed.formId);
    if (parsed.status) setStatus(parsed.status);
    setHasDraft(parsed.hasDraft);
    setPublishedAt(parsed.publishedAt);
  }, []);

  const applyState = useCallback(
    (parsed) => {
      applyMeta(parsed);
      setContent(parsed.content);
      setDisplayName(String(parsed.content?.displayName || ""));
    },
    [applyMeta]
  );

  useEffect(() => {
    if (!initialFormId) {
      setContent(EMPTY_CONTENT);
      setLoading(false);
      return undefined;
    }

    if (skipFetchRef.current === initialFormId) {
      skipFetchRef.current = "";
      return undefined;
    }

    let alive = true;
    setLoading(true);
    setError("");

    (async () => {
      try {
        const res = await getAdminFormSimple(initialFormId);
        if (!alive) return;
        applyState(readPayload(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load this form.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [applyState, initialFormId]);

  // Save. Creates the row the first time, then only ever replaces the working copy.
  const saveDraft = useCallback(
    async (payload, options = {}) => {
      const background = Boolean(options.background);
      if (!formId && !campaignId) {
        const text = "Missing campaignId";
        if (!background) setError(text);
        return { ok: false, error: text };
      }

      const wasNew = !formId;
      if (!background) {
        setBusy(true);
        setError("");
        setMessage(null);
      }

      try {
        const res = formId
          ? await updateAdminFormSimple(formId, payload)
          : await createAdminSimpleForm(campaignId, payload);

        const parsed = readPayload(res);
        applyMeta(parsed);

        if (wasNew && parsed.formId) {
          skipFetchRef.current = parsed.formId;
          const params = new URLSearchParams(searchParams.toString());
          params.set("formId", parsed.formId);
          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
        }

        if (!background) {
          setMessage({ tone: "ok", text: "Draft saved. The live version is unchanged." });
        }
        return { ok: true, formId: parsed.formId || formId };
      } catch (e) {
        const text = getFormErrorMessage(e, "Failed to save the draft.");
        if (!background) setError(text);
        return { ok: false, error: text };
      } finally {
        if (!background) setBusy(false);
      }
    },
    [applyMeta, campaignId, formId, pathname, router, searchParams]
  );

  // Publish always saves first, so it publishes exactly what is on screen.
  async function publish(payload) {
    const saved = await saveDraft(payload);
    if (!saved?.ok) return saved;
    if (!saved.formId) return { ok: false, error: "The draft was saved but the form has no id yet." };

    setBusy(true);
    try {
      await publishAdminForm(saved.formId);
      setStatus("published");
      setHasDraft(false);
      setPublishedAt(new Date().toISOString());
      setMessage({ tone: "ok", text: "Published. This is now the live version." });
      toast.success("Published");
      return { ok: true };
    } catch (e) {
      const text = formatSimplePublishError(e) || getFormErrorMessage(e, "Failed to publish.");
      setError(text);
      return { ok: false, error: text };
    } finally {
      setBusy(false);
    }
  }

  /*
    Opens the real popup in a new tab. It saves first, so the tab shows exactly what is on screen,
    even when nothing was saved yet.
  */
  async function preview(payload) {
    /*
      Opened now, while the click is still the reason for it. A tab opened after the two requests
      below would be treated as a popup and blocked by the browser.
    */
    const tab = window.open("about:blank", "_blank");

    const saved = await saveDraft(payload);
    if (!saved?.ok) {
      tab?.close();
      return saved;
    }

    if (!saved.formId) {
      tab?.close();
      return { ok: false, error: "The draft was saved but the form has no id yet." };
    }

    setBusy(true);
    try {
      const res = await createAdminSimpleFormPreviewLink(saved.formId);
      const token = String(res?.data?.data?.token || res?.data?.token || "").trim();

      if (!token) {
        tab?.close();
        const text = "Could not create the preview link.";
        setError(text);
        return { ok: false, error: text };
      }

      const url = `${hcusaSiteUrl}/donate/preview?token=${encodeURIComponent(token)}`;

      if (tab) tab.location.href = url;
      else window.open(url, "_blank", "noopener");

      return { ok: true };
    } catch (e) {
      tab?.close();
      const text = e?.message || "Could not create the preview link.";
      setError(text);
      return { ok: false, error: text };
    } finally {
      setBusy(false);
    }
  }

  async function discardDraft() {
    if (!formId) return;

    setBusy(true);
    setError("");
    setMessage(null);

    try {
      await discardAdminSimpleForm(formId);
      const res = await getAdminFormSimple(formId);
      applyState(readPayload(res));
      setMessage({ tone: "ok", text: "Draft discarded. Back to the live version." });
      toast.success("Draft discarded");
    } catch (e) {
      setError(e?.message || "Failed to discard the draft.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className={embedded ? "space-y-3 pt-6" : "p-4 md:p-6"}>
        <Skeleton className="h-6 w-48" />
      </div>
    );
  }

  const heading = displayName.trim() || (formId ? "Edit Simple Form" : "Create Form");

  const editor = (
    <SimpleFormEditor
      initial={content || EMPTY_CONTENT}
      busy={busy}
      hasDraft={hasDraft}
      publishedAt={publishedAt}
      message={message}
      formId={formId}
      onDisplayNameChange={setDisplayName}
      onSubmit={saveDraft}
      onPublish={publish}
      onPreview={preview}
      onDiscard={discardDraft}
    />
  );

  if (embedded) {
    return (
      <div className="space-y-4">
        {error ? (
          <Alert variant="destructive" className="mt-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {editor}
      </div>
    );
  }

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              campaignId
                ? router.push(`/admin/campaigns/${campaignId}?tab=forms`)
                : router.push("/admin/forms")
            }
            className="gap-2"
          >
            <ChevronLeft />
            Back
          </Button>
          <h1 className="line-clamp-2 break-words text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
            {heading}
          </h1>
          {status ? <StatusPill status={status} /> : null}
          <Badge variant="secondary">Simple</Badge>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {formId ? `Form ID: ${formId}` : "Not saved yet"}
          {campaignId ? (
            <>
              {" · Campaign: "}
              <Link
                href={`/admin/campaigns/${campaignId}`}
                className="underline-offset-4 hover:underline"
              >
                {campaignId}
              </Link>
            </>
          ) : null}
        </p>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {editor}
    </main>
  );
}

const SimpleFormPageClient = ({ embedded = false, formId = "", campaignId = "" } = {}) => {
  return (
    <FormEditorGuardProvider>
      <SimpleFormHost embedded={embedded} formIdProp={formId} campaignIdProp={campaignId} />
    </FormEditorGuardProvider>
  );
};

export default SimpleFormPageClient;
