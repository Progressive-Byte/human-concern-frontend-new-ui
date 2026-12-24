"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  createAdminCampaignForm,
  getAdminCategories,
  getAdminDesignations,
  updateAdminFormBasics,
  updateAdminFormCauses,
  updateAdminFormGoalsDates,
} from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import { getOrCreateInternalCampaignId } from "../utils/internalCampaignId";
import {
  SPECIAL_TYPES,
  readFormItems,
  isActiveCategory,
  readCreatedFormId,
  validateQuickStartForm,
  buildQuickStartBasicsPayload,
  buildQuickStartGoalsPayload,
} from "../utils/complexFormQuickStart";
import FieldError from "./FieldError";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SettingsGroup } from "./builder/SettingsBlocks";

const ComplexFormQuickStartModal = ({ open = false, campaignId = "", onClose }) => {
  const router = useRouter();
  const toast = useToast();

  const [displayName, setDisplayName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [campaignType, setCampaignType] = useState("normal");
  const [specialOpen, setSpecialOpen] = useState(false);

  const [categoryIds, setCategoryIds] = useState([]);
  const [categoryQuery, setCategoryQuery] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");

  const [designationIds, setDesignationIds] = useState([]);
  const [designationQuery, setDesignationQuery] = useState("");
  const [designations, setDesignations] = useState([]);
  const [designationsLoading, setDesignationsLoading] = useState(true);
  const [designationsError, setDesignationsError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [topError, setTopError] = useState("");
  const [draftFormId, setDraftFormId] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;

    setDisplayName("");
    setShortDescription("");
    setCampaignType("normal");
    setSpecialOpen(false);
    setCategoryIds([]);
    setCategoryQuery("");
    setCategories([]);
    setCategoriesError("");
    setCategoriesLoading(true);
    setStartAt("");
    setEndAt("");
    setDesignationIds([]);
    setDesignationQuery("");
    setDesignations([]);
    setDesignationsError("");
    setDesignationsLoading(true);
    setSubmitting(false);
    setShowValidation(false);
    setTopError("");
    setDraftFormId("");

    (async () => {
      try {
        const res = await getAdminCategories({ page: "1", limit: "200", order: "asc", status: "active" });
        if (!alive) return;
        setCategories(readFormItems(res).filter(isActiveCategory));
      } catch (e) {
        if (!alive) return;
        setCategoriesError(getFormErrorMessage(e, "We couldn’t load the categories."));
      } finally {
        if (!alive) return;
        setCategoriesLoading(false);
      }
    })();

    (async () => {
      try {
        const res = await getAdminDesignations({ page: "1", limit: "200", order: "asc", status: "active" });
        if (!alive) return;
        setDesignations(readFormItems(res));
      } catch (e) {
        if (!alive) return;
        setDesignationsError(getFormErrorMessage(e, "We couldn’t load the designations."));
      } finally {
        if (!alive) return;
        setDesignationsLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [open, campaignId]);

  function toggleCategoryId(id) {
    const key = String(id || "").trim();
    if (!key) return;
    if (categoryIds.includes(key)) {
      setCategoryIds(categoryIds.filter((x) => x !== key));
      return;
    }
    if (categoryIds.length >= 10) {
      toast.error("Choose no more than 10 categories.");
      return;
    }
    setCategoryIds([...categoryIds, key]);
  }

  function toggleDesignationId(id) {
    const key = String(id || "").trim();
    if (!key) return;
    if (designationIds.includes(key)) {
      setDesignationIds(designationIds.filter((x) => x !== key));
      return;
    }
    setDesignationIds([...designationIds, key]);
  }

  const isSpecialType = campaignType === "ramadan" || campaignType === "qurbani";
  const specialActive = specialOpen || isSpecialType;
  const normalActive = !specialActive;

  const query = categoryQuery.trim().toLowerCase();
  const filteredCategories = query
    ? categories.filter((c) => {
        const name = String(c?.name || c?.title || c?.slug || "").toLowerCase();
        const id = String(c?.id || c?._id || "").toLowerCase();
        return name.includes(query) || id.includes(query);
      })
    : categories;
  const categoryNameById = new Map(
    categories.map((c) => [String(c?.id || c?._id || "").trim(), String(c?.name || c?.title || c?.slug || "Category")])
  );

  const designationTerm = designationQuery.trim().toLowerCase();
  const filteredDesignations = designationTerm
    ? designations.filter((d) => {
        const name = String(d?.name || "").toLowerCase();
        const code = String(d?.code || "").toLowerCase();
        return name.includes(designationTerm) || code.includes(designationTerm);
      })
    : designations;

  const quickValues = {
    displayName,
    shortDescription,
    campaignType,
    categoryIds,
    startAt,
    endAt,
  };
  const liveErrors = showValidation ? validateQuickStartForm(quickValues) : {};

  async function handleSubmit(event) {
    event.preventDefault();
    setShowValidation(true);
    setTopError("");
    if (Object.keys(validateQuickStartForm(quickValues)).length) {
      toast.error("Check the highlighted fields below.");
      return;
    }

    setSubmitting(true);
    let savedDraftId = draftFormId;
    try {
      const basicsPayload = buildQuickStartBasicsPayload({
        internalCampaignId: getOrCreateInternalCampaignId(campaignId),
        displayName,
        shortDescription,
        campaignType,
        categoryIds,
      });

      if (!savedDraftId) {
        const res = await createAdminCampaignForm(campaignId, basicsPayload);
        savedDraftId = readCreatedFormId(res);
        if (!savedDraftId) throw new Error("The draft was created but its ID was not returned.");
        setDraftFormId(savedDraftId);
      } else {
        await updateAdminFormBasics(savedDraftId, basicsPayload);
      }

      await updateAdminFormGoalsDates(savedDraftId, buildQuickStartGoalsPayload({ startAt, endAt }));

      if (designationIds.length) {
        await updateAdminFormCauses(savedDraftId, { causeIds: [], designationIds });
      }

      toast.success("Draft created");
      onClose?.();
      const params = new URLSearchParams();
      params.set("step", "basics");
      params.set("campaignId", campaignId);
      params.set("formId", savedDraftId);
      params.set("tab", "details");
      router.push(`/admin/forms/new?${params.toString()}`);
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t create the draft. Please try again.");
      setTopError(savedDraftId ? `Draft was created, but some details failed to save: ${msg}` : msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next || submitting) return;
        onClose?.();
      }}
    >
      <DialogContent className="sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle>Create Complex Form</DialogTitle>
          <DialogDescription>
            Fill the required details. The draft is created, then the rest is edited inside Form details.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="max-h-[62dvh] space-y-6 overflow-y-auto pr-1">
            {topError ? (
              <Alert variant="destructive">
                <AlertDescription>{topError}</AlertDescription>
              </Alert>
            ) : null}

            <SettingsGroup title="Basics">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="quick-display-name">
                    Display Name (Public) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="quick-display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Form display name"
                    disabled={submitting}
                  />
                  <FieldError message={liveErrors.displayName} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="quick-short-description">
                    Short Description <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="quick-short-description"
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Short description"
                    disabled={submitting}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <FieldError message={liveErrors.shortDescription} />
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                      {Math.min(200, shortDescription.length)}/200
                    </span>
                  </div>
                </div>
              </div>
            </SettingsGroup>

            <SettingsGroup
              title={
                <>
                  Campaign type <span className="text-destructive">*</span>
                </>
              }
              description="How this form is grouped in the admin system."
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  aria-pressed={normalActive}
                  onClick={() => {
                    setCampaignType("normal");
                    setSpecialOpen(false);
                  }}
                  disabled={submitting}
                  className={`h-auto flex-col items-start gap-1 whitespace-normal rounded-lg px-3 py-2.5 text-left ${
                    normalActive ? "border-primary/40 bg-primary/5" : "bg-background hover:bg-muted/50"
                  }`}
                >
                  <div className="text-sm font-medium text-foreground">Normal Campaign</div>
                  <div className="text-xs font-normal text-muted-foreground">
                    Standard campaign, with or without an end date
                  </div>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  aria-pressed={specialActive}
                  onClick={() => {
                    setSpecialOpen(true);
                    if (!isSpecialType) setCampaignType("normal");
                  }}
                  disabled={submitting}
                  className={`h-auto flex-col items-start gap-1 whitespace-normal rounded-lg px-3 py-2.5 text-left ${
                    specialActive ? "border-primary/40 bg-primary/5" : "bg-background hover:bg-muted/50"
                  }`}
                >
                  <div className="text-sm font-medium text-foreground">Special Campaign</div>
                  <div className="text-xs font-normal text-muted-foreground">
                    Ramadan, Qurbani and other special campaigns
                  </div>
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
                        disabled={submitting || type.disabled}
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
              <FieldError message={liveErrors.campaignType} />
            </SettingsGroup>

            <SettingsGroup
              title={
                <>
                  Categories <span className="text-destructive">*</span>
                </>
              }
              description="Where this form appears in public listings."
              aside={
                <span className="text-xs text-muted-foreground">{categoryIds.length}/10 selected</span>
              }
            >
              <div className="overflow-hidden rounded-lg border bg-background">
                <div className="border-b p-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={categoryQuery}
                      onChange={(e) => setCategoryQuery(e.target.value)}
                      placeholder="Search categories..."
                      className="pl-9"
                      disabled={submitting || categoriesLoading}
                    />
                  </div>
                </div>

                {categoryIds.length ? (
                  <div className="flex flex-wrap gap-1.5 border-b px-2.5 py-2">
                    {categoryIds.map((id) => (
                      <Badge key={id} variant="secondary">
                        {categoryNameById.get(String(id)) || String(id)}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                <div className="sm:max-h-48 sm:overflow-auto">
                  {categoriesLoading ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">Loading categories...</div>
                  ) : categoriesError ? (
                    <div className="px-3 py-3 text-sm text-destructive">{categoriesError}</div>
                  ) : filteredCategories.length === 0 ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">No categories found</div>
                  ) : (
                    <div className="divide-y">
                      {filteredCategories.map((c) => {
                        const id = String(c?.id || c?._id || "").trim();
                        if (!id) return null;
                        const label = String(c?.name || c?.title || c?.slug || "Category");
                        const checked = categoryIds.map(String).includes(id);
                        return (
                          <label
                            key={id}
                            className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm text-foreground transition hover:bg-muted/50"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleCategoryId(id)}
                              disabled={submitting}
                            />
                            <span className="truncate">{label}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                Select 1–10 categories{categoriesLoading ? " (loading...)" : ""}.
              </div>
              <FieldError message={liveErrors.categoryIds} />
            </SettingsGroup>

            <SettingsGroup
              title="Timeline"
              description="Leave the end date empty for an ongoing form."
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="quick-start-at">
                    Start Date <span className="text-destructive">*</span>
                  </Label>
                  <AdminDatePicker
                    id="quick-start-at"
                    value={startAt}
                    onChange={(next) => setStartAt(next)}
                    placeholder="Select a start date"
                    disabled={submitting}
                  />
                  <FieldError message={liveErrors.startAt} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="quick-end-at">End Date (Optional)</Label>
                  <AdminDatePicker
                    id="quick-end-at"
                    value={endAt}
                    onChange={(next) => setEndAt(next)}
                    placeholder="Select an end date"
                    disabled={submitting}
                  />
                  <FieldError message={liveErrors.endAt} />
                </div>
              </div>
            </SettingsGroup>

            <SettingsGroup
              title="Allowed designations"
              description="Optional. Select one or more designations."
              aside={
                <span className="text-xs text-muted-foreground">{designationIds.length} selected</span>
              }
            >
              <div className="overflow-hidden rounded-lg border bg-background">
                <div className="border-b p-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={designationQuery}
                      onChange={(e) => setDesignationQuery(e.target.value)}
                      placeholder="Search designations..."
                      className="pl-9"
                      disabled={submitting || designationsLoading}
                    />
                  </div>
                </div>
                <div className="sm:max-h-44 sm:overflow-auto">
                  {designationsLoading ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">Loading designations...</div>
                  ) : designationsError ? (
                    <div className="px-3 py-3 text-sm text-destructive">{designationsError}</div>
                  ) : designations.length === 0 ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">No designations available.</div>
                  ) : filteredDesignations.length === 0 ? (
                    <div className="px-3 py-3 text-sm text-muted-foreground">No designations found</div>
                  ) : (
                    <div className="divide-y">
                      {filteredDesignations.map((designation) => {
                        const id = String(designation?._id || designation?.id || "").trim();
                        if (!id) return null;
                        const name = String(designation?.name || "").trim() || "Designation";
                        const code = String(designation?.code || "").trim();
                        const checked = designationIds.map(String).includes(id);
                        return (
                          <label
                            key={id}
                            className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm text-foreground transition hover:bg-muted/50"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleDesignationId(id)}
                              disabled={submitting}
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {code ? <span className="font-medium text-foreground">{code}</span> : null}
                              {code ? " — " : ""}
                              {name}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </SettingsGroup>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ComplexFormQuickStartModal;
