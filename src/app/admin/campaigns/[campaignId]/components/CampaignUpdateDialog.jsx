"use client";

import { useRef, useState } from "react";
import RichTextEditor from "@/app/admin/forms/components/RichTextEditor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  createAdminCampaignUpdate,
  editAdminCampaignUpdate,
  publishAdminCampaignUpdate,
  uploadAdminCampaignUpdateImage,
} from "@/services/admin";
import { siteUrl } from "@/utils/constants";
import { humanizeFormError } from "@/utils/formValidationMessages";
import { stripHtml } from "@/utils/richText";

const MAX_IMAGE_BYTES = 1024 * 1024;

/** Writes or edits one campaign update. `item` is null for a new one. */
const CampaignUpdateDialog = ({ campaignId, item, forms, canPublish, onClose, onSaved }) => {
  const fileRef = useRef(null);
  const [savedId, setSavedId] = useState(item?.id || "");
  const [title, setTitle] = useState(item?.title || "");
  const [body, setBody] = useState(item?.body || "");
  const [imagePath, setImagePath] = useState(item?.imagePath || "");
  const [formIds, setFormIds] = useState(item?.formIds || []);
  const [onlySome, setOnlySome] = useState(Boolean(item?.formIds?.length));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isPublished = item?.status === "published";
  const busy = saving || uploading;

  async function uploadImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError("The photo is too big. Use a photo smaller than 1 MB.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const res = await uploadAdminCampaignUpdateImage(campaignId, file);
      setImagePath(res?.data?.path || "");
    } catch (err) {
      setError(humanizeFormError(err?.message) || "Could not upload the photo.");
    } finally {
      setUploading(false);
    }
  }

  function toggleForm(id) {
    setFormIds((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]));
  }

  async function save(publish) {
    if (!title.trim()) return setError("Write a title.");
    if (!stripHtml(body)) return setError("Write some text.");
    if (onlySome && !formIds.length) return setError("Choose at least one form, or show it on all forms.");

    setSaving(true);
    setError("");
    const payload = { title: title.trim(), body, imagePath, formIds: onlySome ? formIds : [] };
    try {
      // A new update is saved first. If publishing then fails, a second try must not save it twice.
      let id = savedId;
      if (id) {
        await editAdminCampaignUpdate(campaignId, id, payload);
      } else {
        id = (await createAdminCampaignUpdate(campaignId, payload)).data.id;
        setSavedId(id);
      }
      if (publish) await publishAdminCampaignUpdate(campaignId, id);
      onSaved(publish ? "Update published" : "Update saved");
    } catch (err) {
      setError(humanizeFormError(err?.message) || "Could not save the update.");
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle>{item ? "Edit update" : "New update"}</DialogTitle>
          <DialogDescription>Donors see this in the Updates tab of the form page.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Field>
            <FieldLabel htmlFor="update-title">Title</FieldLabel>
            <Input
              id="update-title"
              value={title}
              maxLength={150}
              disabled={saving}
              placeholder="We reached 5,000 families"
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>

          <Field>
            <FieldLabel>Text</FieldLabel>
            <RichTextEditor value={body} onChange={setBody} disabled={saving} placeholder="Tell donors what happened" />
          </Field>

          <Field>
            <FieldLabel>Photo (optional)</FieldLabel>
            {imagePath ? (
              <img src={`${siteUrl}${imagePath}`} alt="" className="max-h-48 w-full rounded-lg border object-cover" />
            ) : null}
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
                {uploading ? "Uploading…" : imagePath ? "Change photo" : "Upload photo"}
              </Button>
              {imagePath ? (
                <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setImagePath("")}>
                  Remove
                </Button>
              ) : null}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.gif"
              aria-label="Photo"
              className="hidden"
              onChange={uploadImage}
            />
            <FieldDescription>JPG, PNG, WebP or GIF. Smaller than 1 MB.</FieldDescription>
          </Field>

          <fieldset disabled={saving} className="space-y-2">
            <legend className="mb-2 text-sm font-medium text-foreground">Show on</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="update-forms" checked={!onlySome} onChange={() => setOnlySome(false)} />
              All forms of this campaign
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="update-forms" checked={onlySome} onChange={() => setOnlySome(true)} />
              Only some forms
            </label>
            {onlySome ? (
              <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border p-3">
                {forms.length ? (
                  forms.map((form) => (
                    <label key={form.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={formIds.includes(form.id)} onChange={() => toggleForm(form.id)} />
                      <span className="min-w-0 break-words">{form.name}</span>
                    </label>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">This campaign has no complex forms yet.</p>
                )}
              </div>
            ) : null}
            <p className="text-xs text-muted-foreground">Simple forms have no Updates tab, so updates do not show there.</p>
          </fieldset>

          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button
            type="button"
            variant={isPublished || !canPublish ? "default" : "outline"}
            disabled={busy}
            onClick={() => save(false)}
          >
            {isPublished ? "Save changes" : "Save draft"}
          </Button>
          {!isPublished && canPublish ? (
            <Button type="button" disabled={busy} onClick={() => save(true)}>
              {saving ? "Saving…" : "Publish"}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CampaignUpdateDialog;
