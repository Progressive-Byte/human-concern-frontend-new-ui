"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";
import { getAdminFormMedia, updateAdminFormMedia } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import useStepAutosave from "../hooks/useStepAutosave";
import { siteUrl } from "@/utils/constants";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import StepErrorSummary from "./StepErrorSummary";
import WizardFooterNav from "./WizardFooterNav";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsGroup } from "./builder/SettingsBlocks";

function normalizeMediaResponse(res) {
  return res?.data?.data || res?.data?.item || res?.data?.media || res?.data || {};
}

function toImageObj(value) {
  if (!value) return null;
  if (typeof value === "string") return { path: value, alt: "" };
  const path = String(value?.path || "").trim();
  if (!path) return null;
  return { path, alt: String(value?.alt || "").trim() };
}

function toImageList(value) {
  const list = Array.isArray(value) ? value : [];
  return list.map(toImageObj).filter(Boolean);
}

function resolveAssetUrl(path) {
  const p = String(path || "").trim();
  if (!p) return "";
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  if (p.startsWith("/")) return `${siteUrl}${p}`;
  return `${siteUrl}/${p}`;
}

async function fetchRemoteFile(path, fileName) {
  const url = resolveAssetUrl(path);
  const res = await fetch(url);
  if (!res.ok) throw new Error("We couldn’t load the existing image.");
  const blob = await res.blob();
  return new File([blob], fileName, { type: blob.type || undefined });
}

function isValidUrl(value) {
  const s = String(value || "").trim();
  if (!s) return true;
  try {
    new URL(s);
    return true;
  } catch {
    return false;
  }
}

function isValidImageType(file) {
  if (!file) return { valid: true };
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  return {
    valid: allowedTypes.includes(file.type),
    fileName: file.name,
  };
}

function isValidFileSize(file, maxSizeMB = 1) {
  if (!file) return { valid: true };
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return {
    valid: file.size <= maxSizeBytes,
    fileName: file.name,
    fileSizeMB: (file.size / (1024 * 1024)).toFixed(2),
  };
}

function PreviewEmpty({ label = "Select an image to preview" }) {
  return (
    <Empty className="py-10">
      <EmptyMedia variant="icon">
        <ImageIcon />
      </EmptyMedia>
      <EmptyTitle>{label}</EmptyTitle>
    </Empty>
  );
}

const WizardStepMedia = ({ campaignId, formId, onExit, onSaved, hideFooter = false }) => {
  const toast = useToast();

  const thumbnailInputRef = useRef(null);
  const sliderInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");

  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState("");
  const [sliderFiles, setSliderFiles] = useState([]);
  const [sliderPreviewUrls, setSliderPreviewUrls] = useState([]);

  const [videoUrl, setVideoUrl] = useState("");

  const [serverThumbnail, setServerThumbnail] = useState(null);
  const [serverSliderImages, setServerSliderImages] = useState([]);
  const [removedServerThumbnail, setRemovedServerThumbnail] = useState(false);

  const thumbnailToken = thumbnailFile
    ? `${thumbnailFile.name}:${thumbnailFile.size}:${thumbnailFile.lastModified}`
    : "";
  const sliderToken = sliderFiles
    .map((file) => `${file.name}:${file.size}:${file.lastModified}`)
    .join("|");
  const serverThumbnailPath = String(serverThumbnail?.path || "");
  const serverSliderToken = serverSliderImages.map((image) => String(image?.path || "")).join("|");

  useStepAutosave({
    formId,
    deps: [
      videoUrl,
      thumbnailToken,
      removedServerThumbnail,
      serverThumbnailPath,
      sliderToken,
      serverSliderToken,
    ],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

  const hasLocalThumbnail = Boolean(thumbnailFile && thumbnailPreviewUrl);
  const hasServerThumbnail = Boolean(serverThumbnail?.path) && !removedServerThumbnail;

  const activeThumbnailPreview = hasLocalThumbnail
    ? thumbnailPreviewUrl
    : hasServerThumbnail
      ? resolveAssetUrl(serverThumbnail?.path)
      : "";
  const serverSliderPreviews = useMemo(
    () => serverSliderImages.map((x) => resolveAssetUrl(x.path)).filter(Boolean),
    [serverSliderImages]
  );
  const activeSliderPreviews = useMemo(
    () => [...serverSliderPreviews, ...sliderPreviewUrls].filter(Boolean),
    [serverSliderPreviews, sliderPreviewUrls]
  );

  useEffect(() => {
    return () => {
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
      for (const u of sliderPreviewUrls) URL.revokeObjectURL(u);
    };
  }, []);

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
        const res = await getAdminFormMedia(formId);
        if (!alive) return;
        const d = normalizeMediaResponse(res);

        const thumb = toImageObj(d?.thumbnailImage);
        const sliders = toImageList(d?.sliderImages);
        const video = String(d?.videoUrl || "").trim();

        setServerThumbnail(thumb);
        setServerSliderImages(sliders);
        setVideoUrl(video);
      } catch (e) {
        if (!alive) return;
        setTopError(getFormErrorMessage(e, "We couldn’t load the media. Please try again."));
        setServerThumbnail(null);
        setServerSliderImages([]);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId]);

  function chooseThumbnail() {
    thumbnailInputRef.current?.click?.();
  }

  function chooseSliders() {
    sliderInputRef.current?.click?.();
  }

  function onThumbnailChange(e) {
    const file = e?.target?.files?.[0] || null;
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    if (!file) {
      setThumbnailFile(null);
      setThumbnailPreviewUrl("");
      return;
    }

    const typeValidation = isValidImageType(file);
    if (!typeValidation.valid) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
      return;
    }

    const sizeValidation = isValidFileSize(file, 1);
    if (!sizeValidation.valid) {
      toast.error(`Image is too large. The maximum is 1 MB. Your file is ${sizeValidation.fileSizeMB} MB.`);
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
      return;
    }

    setThumbnailFile(file);
    setThumbnailPreviewUrl(URL.createObjectURL(file));
    setRemovedServerThumbnail(false);
    setTopError("");
  }

  function onSliderChange(e) {
    const files = Array.from(e?.target?.files || []);
    if (!files.length) return;

    for (const file of files) {
      const validation = isValidImageType(file);
      if (!validation.valid) {
        toast.error("Choose a JPG, PNG, or WebP image.");
        if (sliderInputRef.current) sliderInputRef.current.value = "";
        return;
      }
    }

    const remaining = Math.max(0, 10 - serverSliderImages.length - sliderFiles.length);
    if (remaining <= 0) {
      toast.error("Choose up to 10 slider images.");
      if (sliderInputRef.current) sliderInputRef.current.value = "";
      return;
    }

    const toAdd = files.slice(0, remaining);
    const urls = toAdd.map((f) => URL.createObjectURL(f));

    setSliderFiles((prev) => [...(Array.isArray(prev) ? prev : []), ...toAdd]);
    setSliderPreviewUrls((prev) => [...(Array.isArray(prev) ? prev : []), ...urls]);

    if (sliderInputRef.current) sliderInputRef.current.value = "";
  }

  function removeThumbnail() {
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    setThumbnailFile(null);
    setThumbnailPreviewUrl("");
    if (serverThumbnail?.path) setRemovedServerThumbnail(true);
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
  }

  function removeServerSliderAt(index) {
    setServerSliderImages((prev) => {
      const next = Array.isArray(prev) ? [...prev] : [];
      next.splice(index, 1);
      return next;
    });
  }

  function removeLocalSliderAt(index) {
    setSliderFiles((prev) => {
      const next = Array.isArray(prev) ? [...prev] : [];
      next.splice(index, 1);
      return next;
    });
    setSliderPreviewUrls((prev) => {
      const next = Array.isArray(prev) ? [...prev] : [];
      const removed = next.splice(index, 1)[0];
      if (removed) URL.revokeObjectURL(removed);
      return next;
    });
    if (sliderInputRef.current) sliderInputRef.current.value = "";
  }

  async function save({ goNext, silent = false } = { goNext: false }) {
    if (!silent) setTopError("");

    if (!campaignId) {
      if (!silent) toast.error("This form is not linked to a campaign. Go back and choose a campaign.");
      return { ok: false, error: "This form is not linked to a campaign." };
    }
    if (!formId) {
      if (!silent) toast.error("Finish Basics first.");
      return { ok: false, error: "Finish Basics first." };
    }

    const nextVideoUrl = String(videoUrl || "").trim();
    if (!isValidUrl(nextVideoUrl)) {
      if (!silent) {
        setTopError("Enter a valid video link.");
        toast.error("Enter a valid video link.");
      }
      return { ok: false, error: "Enter a valid video link." };
    }

    const hasAnyFile = Boolean(thumbnailFile) || sliderFiles.length > 0;
    const hasThumbnail = Boolean(thumbnailFile) || hasServerThumbnail;

    if (goNext && !hasThumbnail) {
      const msg = "Add a thumbnail image before continuing.";
      if (!silent) {
        setTopError(msg);
        toast.error(msg);
      }
      return { ok: false, error: msg };
    }

    let body;
    if (hasAnyFile) {
      const fd = new FormData();

      if (thumbnailFile) {
        fd.append("thumbnailImage", thumbnailFile);
      } else if (removedServerThumbnail) {
        // Explicitly clear the saved thumbnail instead of re-uploading it.
        fd.append("removeThumbnail", "1");
      } else if (hasServerThumbnail) {
        try {
          fd.append("thumbnailImage", await fetchRemoteFile(serverThumbnail.path, "thumbnail.jpg"));
        } catch {
          if (!silent) {
            setTopError("Couldn’t upload the existing thumbnail. Choose it again.");
            toast.error("Couldn’t upload the existing thumbnail. Choose it again.");
          }
          return { ok: false, error: "Couldn’t upload the existing thumbnail." };
        }
      }

      // Keep the already-saved slider images the admin didn't remove; upload only the new files.
      fd.append(
        "retainedSliderImages",
        JSON.stringify(serverSliderImages.map((x) => x?.path).filter(Boolean))
      );
      for (const f of sliderFiles) fd.append("sliderImages", f);
      // Always send the URL, even when cleared — omitting it would leave the stored one in place.
      fd.append("videoUrl", nextVideoUrl);
      body = fd;
    } else {
      body = JSON.stringify({
        thumbnailImage: hasServerThumbnail
          ? { path: serverThumbnail.path, alt: serverThumbnail.alt || undefined }
          : null,
        sliderImages: serverSliderImages
          .filter((x) => x?.path)
          .map((x) => ({ path: x.path, alt: x.alt || undefined })),
        videoUrl: nextVideoUrl,
      });
    }

    if (!silent) setSaving(true);
    try {
      const res = await updateAdminFormMedia(formId, body);
      const d = normalizeMediaResponse(res);
      const thumb = d && "thumbnailImage" in d ? toImageObj(d.thumbnailImage) : serverThumbnail;
      const sliders = Array.isArray(d?.sliderImages) ? toImageList(d.sliderImages) : serverSliderImages;

      setServerThumbnail(thumb);
      setServerSliderImages(sliders);

      // The chosen files are now persisted server-side; drop the local previews so they
      // don't render twice, and reset removals against the saved list.
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
      setThumbnailFile(null);
      setThumbnailPreviewUrl("");
      for (const u of sliderPreviewUrls) URL.revokeObjectURL(u);
      setSliderFiles([]);
      setSliderPreviewUrls([]);
      setRemovedServerThumbnail(false);

      if (typeof d?.videoUrl === "string") setVideoUrl(d.videoUrl);
      setTopError("");

      if (!silent) toast.success("Media saved");
      onSaved?.();

      if (goNext) {
        onExit?.({ nextStep: "unavailable-page" });
      }
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save the media. Please try again.");
      if (!silent) {
        setTopError(msg);
        toast.error(msg);
      }
      return { ok: false, error: msg };
    } finally {
      if (!silent) setSaving(false);
    }
  }

  if (!formId) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Finish Basics first to create the form.
          <div className="mt-4">
            <Button type="button" variant="outline" onClick={() => onExit?.({ nextStep: "basics" })}>
              Back to Basics
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <StepErrorSummary topError={topError} />

      <SettingsGroup
        title="Campaign media"
        description="Add images and media to make your campaign stand out."
      >
        <div className="space-y-6">
          <div>
            <Label>
              Thumbnail Image <span className="text-destructive">*</span>
            </Label>
            <div className="mt-1 text-xs text-muted-foreground">
              Used as the main preview image. Upload JPG, PNG, or WebP images (max 1 MB).
            </div>

            <input ref={thumbnailInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onThumbnailChange} className="hidden" />

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={chooseThumbnail} disabled={saving}>
                Choose Image
              </Button>
              {thumbnailFile ? <div className="text-xs text-muted-foreground">{thumbnailFile.name}</div> : null}
              {thumbnailFile || hasServerThumbnail ? (
                <Button type="button" variant="destructive" size="sm" onClick={removeThumbnail} disabled={saving}>
                  Remove
                </Button>
              ) : null}
            </div>

            <div className="mt-3 rounded-xl border bg-muted/40 p-4">
              {loading ? (
                <Skeleton className="h-56 w-full rounded-xl" />
              ) : activeThumbnailPreview ? (
                <img src={activeThumbnailPreview} alt="Thumbnail preview" className="max-h-80 w-full rounded-xl bg-background object-contain" />
              ) : (
                <PreviewEmpty />
              )}
            </div>
          </div>

          <div>
            <Label>Slider Images (Optional)</Label>
            <div className="mt-1 text-xs text-muted-foreground">
              Up to 10 images. Upload JPG, PNG, or WebP images.
            </div>

            <input
              ref={sliderInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={onSliderChange}
              className="hidden"
            />

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={chooseSliders} disabled={saving}>
                Choose Images
              </Button>
              {serverSliderImages.length + sliderFiles.length ? (
                <div className="text-xs text-muted-foreground">{serverSliderImages.length + sliderFiles.length} selected</div>
              ) : null}
            </div>

            {loading ? (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-28 rounded-xl" />
                ))}
              </div>
            ) : activeSliderPreviews.length === 0 ? (
              <div className="mt-3 rounded-xl border bg-muted/40 p-4">
                <PreviewEmpty label="Select images to preview" />
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {serverSliderPreviews.map((src, idx) => (
                  <div key={`${src}-${idx}`} className=" relative rounded-xl border bg-background p-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => removeServerSliderAt(idx)}
                      disabled={saving}
                      className="absolute right-2 top-2 z-10 h-7"
                    >
                      Remove
                    </Button>
                    <img src={src} alt={`Slider preview ${idx + 1}`} className="aspect-[4/3] w-full rounded-lg object-cover" />
                  </div>
                ))}
                {sliderPreviewUrls.map((src, idx) => (
                  <div key={`${src}-${idx}`} className=" relative rounded-xl border bg-background p-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => removeLocalSliderAt(idx)}
                      disabled={saving}
                      className="absolute right-2 top-2 z-10 h-7"
                    >
                      Remove
                    </Button>
                    <img
                      src={src}
                      alt={`Slider preview ${serverSliderPreviews.length + idx + 1}`}
                      className="aspect-[4/3] w-full rounded-lg object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="media-video-url">Video URL (Optional)</Label>
            <Input
              id="media-video-url"
              value={videoUrl}
              onChange={(e) => {
                setVideoUrl(e.target.value);
                setTopError("");
              }}
              placeholder="https://youtube.com/watch?v=..."
              disabled={saving}
            />
            <div className="text-xs text-muted-foreground">Enter a valid video link.</div>
          </div>
        </div>
      </SettingsGroup>

      {hideFooter ? null : (
      <WizardFooterNav
        saving={saving}
        onBack={() => onExit?.({ nextStep: "addons" })}
        onSave={() => save({ goNext: false })}
        onNext={() => save({ goNext: true })}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
}
export default WizardStepMedia;
