"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertIcon } from "@/components/common/SvgIcon";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { useAdminAuth } from "@/context/AdminAuthContext";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import {
  getAdminTranslationSettings,
  updateAdminTranslationSettings,
  translateAdminTranslation,
} from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import TranslationTabs from "./components/TranslationTabs";
import LanguagesTab from "./components/LanguagesTab";
import ContentTab from "./components/ContentTab";
import GeoTab from "./components/GeoTab";

function useHasPermission(perm) {
  try {
    const ctx = useAdminAuth();
    const admin = ctx?.admin;
    if (!admin) return true;
    const role = String(admin?.role || "").toLowerCase();
    if (role === "super_admin" || role === "super-admin" || role === "admin" || role === "owner") return true;
    const perms = Array.isArray(admin?.permissions) ? admin.permissions : [];
    if (perms.length === 0) return true;
    const required = String(perm || "").toLowerCase();
    const prefix = required.split(".")[0];
    return perms.some((x) => {
      const p = String(x || "").toLowerCase();
      return p === required || p === `${prefix}.*` || p === "*";
    });
  } catch {
    return true;
  }
}

function normalizeObj(res) {
  if (res?.data && typeof res.data === "object" && !Array.isArray(res.data)) return res.data;
  if (res?.data?.data && typeof res.data.data === "object" && !Array.isArray(res.data.data)) return res.data.data;
  return res && typeof res === "object" ? res : {};
}

function groupOf(key) {
  const parts = String(key || "").split(".");
  if (parts[0] === "homepage") return `homepage.${parts[1] || "other"}`;
  return `ui.${parts[1] || "other"}`;
}

const TranslationPageClient = () => {
  const toast = useToast();
  const { admin } = useAdminAuth();
  const canRead = useHasPermission("settings.read");

  const [tab, setTab] = useState("languages");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState("");
  const [error, setError] = useState("");

  const [languages, setLanguages] = useState([]);
  const [geo, setGeo] = useState({});
  const [defaultLanguage, setDefaultLanguage] = useState("en");
  const [translations, setTranslations] = useState({});
  const [sourceStrings, setSourceStrings] = useState({});
  const [newLang, setNewLang] = useState({ code: "", name: "", rtl: false });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminTranslationSettings();
      const data = normalizeObj(res);
      setLanguages(Array.isArray(data.languages) ? data.languages : []);
      setGeo(data.geo && typeof data.geo === "object" ? data.geo : {});
      setDefaultLanguage(data.defaultLanguage || "en");
      setTranslations(data.translations && typeof data.translations === "object" ? data.translations : {});
      setSourceStrings(data.sourceStrings && typeof data.sourceStrings === "object" ? data.sourceStrings : {});
    } catch (e) {
      setError(e?.message || "Failed to load translation settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const enabledLanguages = languages.filter((l) => l.enabled !== false);
  const targetLanguages = enabledLanguages.filter((l) => l.code !== defaultLanguage);
  const sourceKeys = useMemo(() => Object.keys(sourceStrings).sort(), [sourceStrings]);

  const groups = useMemo(() => {
    const map = new Map();
    sourceKeys.forEach((k) => {
      const g = groupOf(k);
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(k);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [sourceKeys]);

  async function saveSettings() {
    setSaving(true);
    setError("");
    try {
      const res = await updateAdminTranslationSettings({
        languages,
        geo,
        defaultLanguage,
      });
      const data = normalizeObj(res);
      setLanguages(Array.isArray(data.languages) ? data.languages : languages);
      setGeo(data.geo && typeof data.geo === "object" ? data.geo : geo);
      setDefaultLanguage(data.defaultLanguage || defaultLanguage);
      toast.success("Saved");
    } catch (e) {
      setError(e?.message || "Save failed.");
      toast.error(e?.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function saveTranslations() {
    setSaving(true);
    setError("");
    try {
      const res = await updateAdminTranslationSettings({ translations });
      const data = normalizeObj(res);
      setTranslations(data.translations && typeof data.translations === "object" ? data.translations : translations);
      toast.success("Translations saved");
    } catch (e) {
      setError(e?.message || "Save failed.");
      toast.error(e?.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  function setString(locale, key, value) {
    setTranslations((prev) => ({
      ...(prev || {}),
      [locale]: { ...((prev || {})[locale] || {}), [key]: value },
    }));
  }

  async function runTranslate(locale) {
    setTranslating(locale);
    setError("");
    try {
      const res = await translateAdminTranslation({ locale });
      const data = normalizeObj(res);
      toast.success(`Translated ${data.translated || 0} strings to ${locale}`);
      await load();
    } catch (e) {
      setError(e?.message || "Translate failed.");
      toast.error(e?.message || "Translate failed.");
    } finally {
      setTranslating("");
    }
  }

  function addLanguage() {
    const code = String(newLang.code || "").trim().toLowerCase();
    if (!/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(code)) {
      toast.error("Enter a valid language code, e.g. es or pt-BR");
      return;
    }
    if (languages.some((l) => l.code === code)) {
      toast.error("That language is already in the list");
      return;
    }
    setLanguages((prev) => [...prev, { code, name: String(newLang.name || "").trim(), rtl: Boolean(newLang.rtl), enabled: true }]);
    setNewLang({ code: "", name: "", rtl: false });
  }

  const translatedCount = (locale) => {
    const map = translations[locale] || {};
    return sourceKeys.filter((k) => String(map[k] || "").trim()).length;
  };

  if (!canRead) {
    return (
      <main className="min-w-0 space-y-6 p-4 md:p-6">
        <Alert className="border-amber-200 bg-amber-50 text-amber-800">
          <AlertIcon size={16} />
          <AlertDescription className="text-amber-800">
            You do not have the `settings.read` permission to access this area.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Translation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the languages of the public website and translate its content. Donation pages stay English.
          </p>
        </div>
        <AdminHeaderActions admin={admin} />
      </div>

      <TranslationTabs value={tab} onChange={setTab} />

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : null}

      {!loading && tab === "languages" ? (
        <LanguagesTab
          languages={languages}
          setLanguages={setLanguages}
          defaultLanguage={defaultLanguage}
          setDefaultLanguage={setDefaultLanguage}
          newLang={newLang}
          setNewLang={setNewLang}
          addLanguage={addLanguage}
          saving={saving}
          onSave={saveSettings}
        />
      ) : null}

      {!loading && tab === "content" ? (
        <ContentTab
          groups={groups}
          sourceKeys={sourceKeys}
          sourceStrings={sourceStrings}
          targetLanguages={targetLanguages}
          translations={translations}
          setString={setString}
          translatedCount={translatedCount}
          runTranslate={runTranslate}
          translating={translating}
          saving={saving}
          onSave={saveTranslations}
        />
      ) : null}

      {!loading && tab === "geo" ? (
        <GeoTab geo={geo} setGeo={setGeo} defaultLanguage={defaultLanguage} saving={saving} onSave={saveSettings} />
      ) : null}
    </main>
  );
};

export default TranslationPageClient;
