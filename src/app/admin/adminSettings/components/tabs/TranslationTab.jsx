"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Languages } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { AlertIcon } from "@/components/common/SvgIcon";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { getAdminTranslationSettings, updateAdminTranslationSettings } from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function normalizeObj(res) {
  if (res?.data && typeof res.data === "object" && !Array.isArray(res.data)) return res.data;
  if (res?.data?.data && typeof res.data.data === "object" && !Array.isArray(res.data.data)) return res.data.data;
  return res && typeof res === "object" ? res : {};
}

// Google Translate API key. The key is write-only: it is stored encrypted, only its last 4
// characters are ever returned, and the field is cleared after a successful save.
const TranslationTab = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [hasKey, setHasKey] = useState(false);
  const [last4, setLast4] = useState("");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminTranslationSettings();
        if (!alive) return;
        const data = normalizeObj(res);
        setHasKey(Boolean(data.hasGoogleApiKey));
        setLast4(String(data.googleApiKeyLast4 || ""));
      } catch (e) {
        if (alive) setError(e?.message || "Failed to load translation settings.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function save(patch) {
    setSaving(true);
    setError("");
    try {
      const res = await updateAdminTranslationSettings(patch);
      const data = normalizeObj(res);
      setHasKey(Boolean(data.hasGoogleApiKey));
      setLast4(String(data.googleApiKeyLast4 || ""));
      setDraft("");
      toast.success("Saved");
    } catch (e) {
      setError(e?.message || "Save failed.");
      toast.error(e?.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <SettingsSectionCard
        icon={<Languages className="size-5" />}
        title="Google Translate API key"
        subtitle="Used by the Translate button that fills a language in automatically. Stored encrypted — the key is never shown again after saving."
      >
        {error ? (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon size={16} />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Status:</span>
          {loading ? (
            <span className="text-muted-foreground">Loading…</span>
          ) : hasKey ? (
            <StatusBadge tone="success">Saved{last4 ? ` (••••${last4})` : ""}</StatusBadge>
          ) : (
            <StatusBadge tone="warning">Not set</StatusBadge>
          )}
        </div>

        <div className="mt-4 space-y-3">
          <Input
            type="password"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Paste your Google Translate API key"
            aria-label="Google Translate API key"
            disabled={loading || saving}
          />
          <p className="text-xs text-muted-foreground">
            Google Cloud Translation v2 key (usually starts with <span className="font-mono">AIza</span>). Leave
            this empty to keep the key you already saved.
          </p>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => save({ googleApiKey: draft })}
              disabled={loading || saving || !draft.trim()}
            >
              {saving ? "Saving…" : "Save key"}
            </Button>
            {hasKey ? (
              <Button
                type="button"
                variant="outline"
                className="text-destructive"
                onClick={() => save({ clearGoogleApiKey: true })}
                disabled={loading || saving}
              >
                Clear key
              </Button>
            ) : null}
          </div>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<Languages className="size-5" />}
        title="Languages & website content"
        subtitle="Enable languages, translate the website and set up geo detection on the Translation page."
      >
        <Link href="/admin/translation" className={buttonVariants({ variant: "outline" })}>
          Open Translation
        </Link>
      </SettingsSectionCard>
    </div>
  );
};

export default TranslationTab;
