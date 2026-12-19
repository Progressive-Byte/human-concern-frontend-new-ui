"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { getAdminCategories, getAdminFormBasics, updateAdminFormBasics } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import useStepAutosave from "../hooks/useStepAutosave";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import FieldError from "./FieldError";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { SettingsGroup } from "./builder/SettingsBlocks";
import useToggleRow from "./builder/useToggleRow";

const SPECIAL_TYPES = [
  { value: "ramadan", label: "Ramadan Campaign", hint: "Extra requirements apply" },
  { value: "qurbani", label: "Qurbani Campaign", hint: "Coming soon", disabled: true },
  { value: "other", label: "Other Special Campaign", hint: "Coming soon", disabled: true },
];

function normalizeBasicsResponse(res) {
  return res?.data?.data || res?.data?.item || res?.data?.basics || res?.data || {};
}

function isActiveCategory(cat) {
  const status = String(cat?.status || "").trim().toLowerCase();
  if (!status) return true;
  return status === "active";
}

function readOrgImage(value) {
  if (typeof value === "string") return value.trim();
  return String(value?.path || value?.url || value?.location || "").trim();
}

/**
 * Campaign type, categories and partner branding for a form.
 *
 * Kept separate from Basics so each section saves only the fields it owns. The API merges the
 * patch into the stored basics, so editing here can never overwrite the name/description fields.
 */
const BasicsCampaignSection = ({ formId = "", onSaved }) => {
  const toast = useToast();
  const partnerRow = useToggleRow();

  const [loading, setLoading] = useState(Boolean(formId));
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [campaignType, setCampaignType] = useState("normal");
  const [specialOpen, setSpecialOpen] = useState(false);
  const isSpecialType = campaignType === "ramadan" || campaignType === "qurbani";
  const specialActive = specialOpen || isSpecialType;
  const normalActive = !specialActive;

  const [categoryIds, setCategoryIds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [categoryQuery, setCategoryQuery] = useState("");

  const [collaborating, setCollaborating] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [organizationImage, setOrganizationImage] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageRemoved, setImageRemoved] = useState(false);

  const imageToken = imageFile ? `${imageFile.name}:${imageFile.size}:${imageFile.lastModified}` : "";

  useStepAutosave({
    formId,
    deps: [campaignType, categoryIds, collaborating, organizationName, organizationImage, imageToken, imageRemoved],
    ready: Boolean(formId) && !loading,
    persist: () => save({ silent: true }),
  });

  useEffect(() => {
    if (!formId) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setTopError("");
    (async () => {
      try {
        const res = await getAdminFormBasics(formId);
        if (!alive) return;
        const d = normalizeBasicsResponse(res);
        const pub = d?.public || {};
        const name = String(pub?.collaborationOrganizationName || "").trim();
        const image = readOrgImage(pub?.collaborationOrganizationImage);
        const storedType = String(pub?.campaignType || "normal");
        setCampaignType(storedType === "seasonal" || storedType === "ongoing" ? "normal" : storedType);
        setSpecialOpen(storedType === "ramadan" || storedType === "qurbani");
        setCategoryIds(Array.isArray(pub?.categoryIds) ? pub.categoryIds.map((x) => String(x).trim()).filter(Boolean) : []);
        setOrganizationName(name);
        setOrganizationImage(image);
        setCollaborating(Boolean(name) || Boolean(image));
        setImageFile(null);
        setImagePreview("");
        setImageRemoved(false);
      } catch (e) {
        if (!alive) return;
        setTopError(getFormErrorMessage(e, "We couldn’t load these settings. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [formId]);

  useEffect(() => {
    let alive = true;
    setCategoriesLoading(true);
    setCategoriesError("");
    (async () => {
      try {
        const res = await getAdminCategories({ page: "1", limit: "200", order: "asc", status: "active" });
        if (!alive) return;
        const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
        setCategories((Array.isArray(items) ? items : []).filter(isActiveCategory));
      } catch (e) {
        if (!alive) return;
        setCategories([]);
        setCategoriesError(getFormErrorMessage(e, "We couldn’t load the categories. Please try again."));
      } finally {
        if (!alive) return;
        setCategoriesLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [imageFile]);

  const categoryOptions = useMemo(() => (Array.isArray(categories) ? categories : []), [categories]);
  const filteredCategoryOptions = useMemo(() => {
    const q = String(categoryQuery || "").trim().toLowerCase();
    if (!q) return categoryOptions;
    return categoryOptions.filter((c) => {
      const name = String(c?.name || c?.title || c?.slug || "").toLowerCase();
      const id = String(c?.id || c?._id || "").toLowerCase();
      return name.includes(q) || id.includes(q);
    });
  }, [categoryOptions, categoryQuery]);
  const categoryNameById = useMemo(() => {
    const map = new Map();
    for (const c of categoryOptions) {
      const id = String(c?.id || c?._id || "").trim();
      if (!id) continue;
      map.set(id, String(c?.name || c?.title || c?.slug || "Category"));
    }
    return map;
  }, [categoryOptions]);

  useEffect(() => {
    if (categoriesLoading) return;
    const idSet = new Set(
      categoryOptions.map((c) => String(c?.id || c?._id || "").trim()).filter(Boolean)
    );
    if (!idSet.size) return;
    setCategoryIds((prev) => (Array.isArray(prev) ? prev.filter((id) => idSet.has(String(id).trim())) : []));
  }, [categoriesLoading, categoryOptions]);

  function toggleCategoryId(id) {
    const key = String(id || "").trim();
    if (!key) return;
    setCategoryIds((prev) => {
      const current = Array.isArray(prev) ? prev.map((x) => String(x).trim()).filter(Boolean) : [];
      if (current.includes(key)) return current.filter((x) => x !== key);
      if (current.length >= 10) {
        toast.error("Choose no more than 10 categories.");
        return current;
      }
      return [...current, key];
    });
  }

  async function refreshCollaboration() {
    try {
      const res = await getAdminFormBasics(formId);
      const d = normalizeBasicsResponse(res);
      const pub = d?.public || {};
      const name = String(pub?.collaborationOrganizationName || "").trim();
      const image = readOrgImage(pub?.collaborationOrganizationImage);
      setOrganizationName(name);
      setOrganizationImage(image);
      setCollaborating(Boolean(name) || Boolean(image));
      setImageFile(null);
      setImagePreview("");
      setImageRemoved(false);
    } catch {}
  }

  async function save({ silent = false } = {}) {
    if (!formId) {
      return { ok: false, error: "Fill in Basics first." };
    }
    if (!silent) setTopError("");

    const errors = {};
    if (!["normal", "ramadan", "qurbani"].includes(campaignType)) {
      errors.campaignType = "Choose a campaign type.";
    }
    const uniqueCats = Array.from(new Set((Array.isArray(categoryIds) ? categoryIds : []).map((x) => String(x).trim()).filter(Boolean)));
    if (uniqueCats.length > 10) errors.categoryIds = "Choose no more than 10 categories.";
    if (!silent && collaborating && !organizationName.trim() && !organizationImage && !imageFile) {
      errors.collaborationName = "Add an organization name or logo.";
    }
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      if (!silent) toast.error("Check the highlighted fields.");
      return { ok: false, error: "Check the highlighted fields." };
    }

    const pub = {
      campaignType,
      categoryIds: uniqueCats,
    };

    if (!collaborating) {
      pub.collaborationOrganizationName = null;
      pub.collaborationOrganizationImage = null;
    } else {
      if (imageRemoved) pub.collaborationOrganizationImage = null;
      else if (!imageFile && organizationImage && organizationImage.startsWith("/uploads/")) {
        pub.collaborationOrganizationImage = { path: organizationImage };
      }
      if (organizationName.trim()) pub.collaborationOrganizationName = organizationName.trim();
    }

    if (!silent) setSaving(true);
    try {
      if (collaborating && imageFile) {
        const fd = new FormData();
        fd.append("public", JSON.stringify(pub));
        fd.append("collaborationOrganizationImage", imageFile);
        await updateAdminFormBasics(formId, fd);
        await refreshCollaboration();
      } else {
        await updateAdminFormBasics(formId, { public: pub });
        if (imageRemoved) await refreshCollaboration();
      }
      setFieldErrors({});
      onSaved?.();
      if (!silent) toast.success("Campaign details saved");
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save these settings. Please try again.");
      if (!silent) {
        setTopError(msg);
        toast.error(msg);
      }
      return { ok: false, error: msg };
    } finally {
      if (!silent) setSaving(false);
    }
  }

  const disabled = saving;

  if (!formId) {
    return (
      <Alert>
        <AlertDescription>Fill in Basics first. Then you can set the campaign type, categories and partner branding here.</AlertDescription>
      </Alert>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {topError ? (
        <Alert variant="destructive">
          <AlertDescription>{topError}</AlertDescription>
        </Alert>
      ) : null}

      <SettingsGroup title={<>Campaign type <span className="text-destructive">*</span></>} description="How this form is grouped in the admin system.">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            aria-pressed={normalActive}
            onClick={() => {
              setCampaignType("normal");
              setSpecialOpen(false);
            }}
            disabled={disabled}
            className={`h-auto flex-col items-start gap-1 whitespace-normal rounded-lg px-3 py-2.5 text-left ${
              normalActive ? "border-primary/40 bg-primary/5" : "bg-background hover:bg-muted/50"
            }`}
          >
            <div className="text-sm font-medium text-foreground">Normal Campaign</div>
            <div className="text-xs font-normal text-muted-foreground">Standard campaign, with or without an end date</div>
          </Button>
          <Button
            type="button"
            variant="outline"
            aria-pressed={specialActive}
            onClick={() => {
              setSpecialOpen(true);
              if (!isSpecialType) setCampaignType("normal");
            }}
            disabled={disabled}
            className={`h-auto flex-col items-start gap-1 whitespace-normal rounded-lg px-3 py-2.5 text-left ${
              specialActive ? "border-primary/40 bg-primary/5" : "bg-background hover:bg-muted/50"
            }`}
          >
            <div className="text-sm font-medium text-foreground">Special Campaign</div>
            <div className="text-xs font-normal text-muted-foreground">Ramadan, Qurbani and other special campaigns</div>
          </Button>
        </div>

        {specialOpen ? (
          <div className="rounded-lg bg-muted/40 p-2.5">
            <div className="mb-1.5 text-xs font-medium text-muted-foreground">Choose a special type</div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {SPECIAL_TYPES.map((type) => (
                <Button
                  key={type.value}
                  type="button"
                  variant="outline"
                  aria-pressed={campaignType === type.value}
                  onClick={() => {
                    if (type.disabled) return;
                    setCampaignType(type.value);
                  }}
                  disabled={disabled || type.disabled}
                  title={type.disabled ? "Not available yet" : undefined}
                  className={`h-auto flex-col items-start gap-0.5 whitespace-normal rounded-md px-2.5 py-2 text-left ${
                    type.disabled
                      ? "opacity-60"
                      : campaignType === type.value
                        ? "border-primary/40 bg-primary/5"
                        : "bg-background hover:bg-muted/50"
                  }`}
                >
                  <div className="text-xs font-medium text-foreground">{type.label}</div>
                  <div className="text-[11px] font-normal text-muted-foreground">{type.hint}</div>
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        <FieldError message={fieldErrors.campaignType} />
      </SettingsGroup>

      <SettingsGroup title={<>Categories <span className="text-destructive">*</span></>} description="Where this form appears in public listings.">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {Array.isArray(categoryIds) ? categoryIds.length : 0}/10 selected
          </span>
        </div>

        <div className="overflow-hidden rounded-lg border bg-background">
          <div className="border-b p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={categoryQuery}
                onChange={(e) => setCategoryQuery(e.target.value)}
                placeholder="Search categories..."
                className="pl-9"
                disabled={disabled || categoriesLoading}
              />
            </div>
          </div>

          {Array.isArray(categoryIds) && categoryIds.length ? (
            <div className="flex flex-wrap gap-1.5 border-b px-2.5 py-2">
              {categoryIds.map((id) => (
                <Badge key={id} variant="secondary">
                  {categoryNameById.get(String(id)) || String(id)}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="max-h-56 overflow-auto">
            {categoriesLoading ? (
              <div className="px-3 py-3 text-sm text-muted-foreground">Loading categories...</div>
            ) : filteredCategoryOptions.length === 0 ? (
              <div className="px-3 py-3 text-sm text-muted-foreground">No categories found</div>
            ) : (
              <div className="divide-y">
                {filteredCategoryOptions.map((c) => {
                  const id = String(c?.id || c?._id || "").trim();
                  if (!id) return null;
                  const label = String(c?.name || c?.title || c?.slug || "Category");
                  const checked = Array.isArray(categoryIds) && categoryIds.map(String).includes(id);

                  return (
                    <label
                      key={id}
                      className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm text-foreground transition hover:bg-muted/50"
                    >
                      <Checkbox checked={checked} onCheckedChange={() => toggleCategoryId(id)} disabled={disabled} />
                      <span className="truncate">{label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {categoriesError ? <div className="text-xs text-destructive">{categoriesError}</div> : null}
        <div className="text-xs text-muted-foreground">
          Select 1–10 categories{categoriesLoading ? " (loading...)" : ""}.
        </div>
        <FieldError message={fieldErrors.categoryIds} />
      </SettingsGroup>

      <SettingsGroup title="Collaborating with" description="Show a partner organization on the donation form. Optional.">
        <div
          ref={partnerRow.rowRef}
          onClick={partnerRow.onRowClick}
          className={`flex items-center justify-between gap-4 rounded-lg border bg-background px-3 py-2.5 ${
            disabled ? "" : "cursor-pointer"
          }`}
        >
          <span className="text-sm text-foreground">Show a partner organization</span>
          <Switch
            checked={collaborating}
            disabled={disabled}
            onCheckedChange={(next) => {
              setCollaborating(Boolean(next));
              if (!next) {
                setOrganizationName("");
                setOrganizationImage("");
                setImageFile(null);
                setImagePreview("");
                setImageRemoved(false);
              }
            }}
          />
        </div>

        {collaborating ? (
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="collaboration-name">Organization name</Label>
              <Input
                id="collaboration-name"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g. Human Concern International"
                disabled={disabled}
              />
              <FieldError message={fieldErrors.collaborationName} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="collaboration-image">Organization logo</Label>
              <div className="flex flex-col gap-3">
                <Input
                  id="collaboration-image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setImageFile(file);
                    setImageRemoved(false);
                  }}
                  disabled={disabled}
                />

                {imagePreview || organizationImage ? (
                  <div className="overflow-hidden rounded-xl border bg-background p-2">
                    <img
                      src={imagePreview || organizationImage}
                      alt=""
                      className="h-28 w-full rounded-lg bg-muted object-contain"
                    />
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-muted-foreground">Optional. Upload a PNG/JPG image.</div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview("");
                      setOrganizationImage("");
                      setImageRemoved(true);
                    }}
                    disabled={disabled || (!imagePreview && !organizationImage)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </SettingsGroup>
    </div>
  );
};

export default BasicsCampaignSection;
