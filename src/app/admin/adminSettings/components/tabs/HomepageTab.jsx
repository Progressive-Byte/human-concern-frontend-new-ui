"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Home, Plus, Save, X } from "lucide-react";
import { siteUrl } from "@/utils/constants";
import SettingsSectionCard from "../SettingsSectionCard";
import AdminSelect from "@/app/admin/components/AdminSelect";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

function imageSrc(path) {
  const p = String(path || "").trim();
  if (!p) return "";
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  if (p.startsWith("/")) return `${siteUrl}${p}`;
  return p;
}

/** Immutably sets a nested path (dot notation) on a plain object. */
function setIn(obj, path, value) {
  const keys = String(path).split(".");
  const clone = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  let cur = clone;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const k = keys[i];
    const next = cur[k];
    cur[k] = Array.isArray(next) ? [...next] : { ...(next || {}) };
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
  return clone;
}

function Group({ value, title, subtitle, children }) {
  return (
    <AccordionItem value={value} className="rounded-lg border px-4">
      <AccordionTrigger>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-foreground">{title}</span>
          {subtitle ? <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{subtitle}</span> : null}
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 border-t pt-4">{children}</div>
      </AccordionContent>
    </AccordionItem>
  );
}

function EnabledRow({ enabled, onChange, disabled, label = "Show this section" }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/50 px-4 py-3">
      <span className="text-sm font-semibold text-foreground">{label}</span>
      <Switch aria-label={label} checked={enabled} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

function ImageField({ label, path, disabled, onUpload, onClear }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const src = useMemo(() => imageSrc(path), [path]);

  async function pick(file) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const next = await onUpload?.(file);
      if (next) onClear?.(next);
    } catch (e) {
      setError(e?.message || "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="rounded-lg bg-muted/50 p-3">
      <div className="mb-2 text-xs font-semibold text-foreground">{label}</div>
      <div className="flex items-center gap-3">
        <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border bg-white">
          {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click?.()} disabled={disabled || busy}>
          {busy ? "Uploading…" : "Upload"}
        </Button>
        {path ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onClear?.("")} disabled={disabled || busy}>
            Remove
          </Button>
        ) : null}
      </div>
      {error ? <div className="mt-2 text-xs text-destructive">{error}</div> : null}
    </div>
  );
}

/** A simple add / remove / reorder list of plain string rows. */
function BadgeList({ items, disabled, onChange, max = 6 }) {
  const list = Array.isArray(items) ? items : [];
  const move = (i, dir) => {
    const next = [...list];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {list.map((b, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input value={b} disabled={disabled} onChange={(e) => onChange(list.map((x, k) => (k === i ? e.target.value : x)))} />
          <Button type="button" variant="outline" size="icon-xs" disabled={disabled} onClick={() => move(i, -1)} aria-label="Move up">
            <ArrowUp />
          </Button>
          <Button type="button" variant="outline" size="icon-xs" disabled={disabled} onClick={() => move(i, 1)} aria-label="Move down">
            <ArrowDown />
          </Button>
          <Button type="button" variant="outline" size="icon-xs" className="text-destructive" disabled={disabled} onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Remove">
            <X />
          </Button>
        </div>
      ))}
      {list.length < max ? (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onChange([...list, ""])} className="gap-1">
          <Plus />
          Add
        </Button>
      ) : null}
    </div>
  );
}

/** A generic add / remove / reorder list of object rows. */
function ObjectList({ items, disabled, onChange, blank, addLabel, max, renderRow }) {
  const list = Array.isArray(items) ? items : [];
  const move = (i, dir) => {
    const next = [...list];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const setRow = (i, patch) => onChange(list.map((row, k) => (k === i ? { ...(row || {}), ...(patch || {}) } : row)));
  return (
    <div className="space-y-3">
      {list.map((row, i) => (
        <div key={i} className="rounded-lg bg-muted/50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">#{i + 1}</span>
            <div className="flex items-center gap-1">
              <Button type="button" variant="outline" size="icon-xs" disabled={disabled} onClick={() => move(i, -1)} aria-label="Move up">
                <ArrowUp />
              </Button>
              <Button type="button" variant="outline" size="icon-xs" disabled={disabled} onClick={() => move(i, 1)} aria-label="Move down">
                <ArrowDown />
              </Button>
              <Button type="button" variant="outline" size="icon-xs" className="text-destructive" disabled={disabled} onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Remove">
                <X />
              </Button>
            </div>
          </div>
          {renderRow(row, (patch) => setRow(i, patch), i)}
        </div>
      ))}
      {!max || list.length < max ? (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onChange([...list, { ...blank }])} className="gap-1">
          <Plus />
          {addLabel || "Add"}
        </Button>
      ) : null}
    </div>
  );
}

function ButtonFields({ prefix, button, onChange, disabled }) {
  const b = button || {};
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <Field>
        <FieldLabel>{`${prefix} label`}</FieldLabel>
        <Input value={b.label || ""} disabled={disabled} onChange={(e) => onChange({ label: e.target.value })} />
      </Field>
      <Field>
        <FieldLabel>{`${prefix} link`}</FieldLabel>
        <Input value={b.href || ""} disabled={disabled} onChange={(e) => onChange({ href: e.target.value })} />
      </Field>
    </div>
  );
}

const STAT_ICONS = [
  { value: "", label: "None" },
  { value: "aid", label: "Aid delivered" },
  { value: "donor", label: "Donors" },
  { value: "country", label: "Countries" },
  { value: "impact", label: "Impact" },
];

const HomepageTab = ({ value, onChange, loading, saving, onSave, onUploadImage }) => {
  const homepage = value && typeof value === "object" ? value : {};
  const set = (path, next) => onChange?.((prev) => setIn(prev || {}, path, next));

  const sections = homepage.sections || {};
  const header = homepage.header || {};
  const footer = homepage.footer || {};
  const hero = sections.hero || {};
  const stats = sections.stats || {};
  const featured = sections.featured || {};
  const sharedLove = sections.sharedLove || {};
  const howItWorks = sections.howItWorks || {};
  const waysToGive = sections.waysToGive || {};
  const ctaBanner = sections.ctaBanner || {};
  const noticeBar = header.noticeBar || {};

  const imageProps = (path) => ({
    disabled: loading,
    onUpload: onUploadImage,
    onClear: (nextPath) => set(path, { ...(path.split(".").reduce((o, k) => (o ? o[k] : undefined), homepage) || {}), path: nextPath }),
  });

  return (
    <SettingsSectionCard
      icon={<Home className="size-5" />}
      title="Homepage"
      subtitle="Edit the landing page content, images and layout"
    >
      <Accordion multiple defaultValue={["hero"]} className="space-y-3">
        <Group value="hero" title="Hero">
          <EnabledRow enabled={hero.enabled !== false} onChange={(v) => set("sections.hero.enabled", v)} disabled={loading} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="hero-title">Title (start)</FieldLabel>
              <Input id="hero-title" value={hero.title || ""} disabled={loading} onChange={(e) => set("sections.hero.title", e.target.value)} placeholder="Give with" />
            </Field>
            <Field>
              <FieldLabel htmlFor="hero-title-accent">Title (accent, italic)</FieldLabel>
              <Input id="hero-title-accent" value={hero.titleAccent || ""} disabled={loading} onChange={(e) => set("sections.hero.titleAccent", e.target.value)} placeholder="Purpose. Transform" />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="hero-subtitle">Subtitle</FieldLabel>
            <Textarea id="hero-subtitle" value={hero.subtitle || ""} disabled={loading} onChange={(e) => set("sections.hero.subtitle", e.target.value)} />
          </Field>
          <ButtonFields prefix="Primary button" button={hero.primaryButton} disabled={loading} onChange={(patch) => set("sections.hero.primaryButton", { ...(hero.primaryButton || {}), ...patch })} />
          <ButtonFields prefix="Secondary button" button={hero.secondaryButton} disabled={loading} onChange={(patch) => set("sections.hero.secondaryButton", { ...(hero.secondaryButton || {}), ...patch })} />
          <ImageField label="Background image" path={hero.backgroundImage?.path} {...imageProps("sections.hero.backgroundImage")} />
          <Field>
            <FieldLabel>Trust badges</FieldLabel>
            <BadgeList items={hero.trustBadges} disabled={loading} onChange={(next) => set("sections.hero.trustBadges", next)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="hero-video">Video URL (YouTube)</FieldLabel>
            <Input id="hero-video" value={hero.videoUrl || ""} disabled={loading} onChange={(e) => set("sections.hero.videoUrl", e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
          </Field>
        </Group>

        <Group value="stats" title="Statistics">
          <EnabledRow enabled={stats.enabled !== false} onChange={(v) => set("sections.stats.enabled", v)} disabled={loading} />
          <ObjectList
            items={stats.items}
            disabled={loading}
            max={6}
            blank={{ value: "", label: "", icon: "" }}
            addLabel="Add stat"
            onChange={(next) => set("sections.stats.items", next)}
            renderRow={(row, setRow) => (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                <Input value={row.value || ""} disabled={loading} placeholder="$2.4M+" onChange={(e) => setRow({ value: e.target.value })} />
                <Input value={row.label || ""} disabled={loading} placeholder="Active Donors" onChange={(e) => setRow({ label: e.target.value })} />
                <AdminSelect
                  value={row.icon || ""}
                  onChange={(next) => setRow({ icon: next })}
                  options={STAT_ICONS}
                  className="w-full"
                  ariaLabel="Stat icon"
                />
              </div>
            )}
          />
        </Group>

        <Group value="featured" title="Featured Campaigns">
          <EnabledRow enabled={featured.enabled !== false} onChange={(v) => set("sections.featured.enabled", v)} disabled={loading} />
          <Field>
            <FieldLabel htmlFor="featured-title">Title</FieldLabel>
            <Input id="featured-title" value={featured.title || ""} disabled={loading} onChange={(e) => set("sections.featured.title", e.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="featured-subtitle">Subtitle</FieldLabel>
            <Textarea id="featured-subtitle" value={featured.subtitle || ""} disabled={loading} onChange={(e) => set("sections.featured.subtitle", e.target.value)} />
          </Field>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="featured-cta-label">Button label</FieldLabel>
              <Input id="featured-cta-label" value={featured.ctaLabel || ""} disabled={loading} onChange={(e) => set("sections.featured.ctaLabel", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="featured-cta-href">Button link</FieldLabel>
              <Input id="featured-cta-href" value={featured.ctaHref || ""} disabled={loading} onChange={(e) => set("sections.featured.ctaHref", e.target.value)} />
            </Field>
          </div>
        </Group>

        <Group value="sharedLove" title="#Sharedlove collage">
          <EnabledRow enabled={sharedLove.enabled !== false} onChange={(v) => set("sections.sharedLove.enabled", v)} disabled={loading} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="shared-eyebrow">Eyebrow</FieldLabel>
              <Input id="shared-eyebrow" value={sharedLove.eyebrow || ""} disabled={loading} onChange={(e) => set("sections.sharedLove.eyebrow", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="shared-title">Title</FieldLabel>
              <Input id="shared-title" value={sharedLove.title || ""} disabled={loading} onChange={(e) => set("sections.sharedLove.title", e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, i) => {
              const slot = sharedLove.images?.[i] || {};
              return (
                <ImageField
                  key={i}
                  label={`Photo ${i + 1}`}
                  path={slot.path}
                  disabled={loading}
                  onUpload={onUploadImage}
                  onClear={(nextPath) => set(`sections.sharedLove.images.${i}`, { ...(slot || {}), path: nextPath })}
                />
              );
            })}
          </div>
          <div className="text-xs text-muted-foreground">
            The collage always shows 9 photos; an empty slot falls back to the built-in image.
          </div>
        </Group>

        <Group value="howItWorks" title="How It Works">
          <EnabledRow enabled={howItWorks.enabled !== false} onChange={(v) => set("sections.howItWorks.enabled", v)} disabled={loading} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="how-title">Title</FieldLabel>
              <Input id="how-title" value={howItWorks.title || ""} disabled={loading} onChange={(e) => set("sections.howItWorks.title", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="how-subtitle">Subtitle</FieldLabel>
              <Input id="how-subtitle" value={howItWorks.subtitle || ""} disabled={loading} onChange={(e) => set("sections.howItWorks.subtitle", e.target.value)} />
            </Field>
          </div>
          <ImageField label="Section background" path={howItWorks.backgroundImage?.path} {...imageProps("sections.howItWorks.backgroundImage")} />
          <ObjectList
            items={howItWorks.steps}
            disabled={loading}
            max={6}
            blank={{ eyebrow: "", title: "", description: "", image: { path: "", alt: "" } }}
            addLabel="Add step"
            onChange={(next) => set("sections.howItWorks.steps", next)}
            renderRow={(row, setRow) => (
              <div className="space-y-2">
                <Input value={row.eyebrow || ""} disabled={loading} placeholder="Sign up &" onChange={(e) => setRow({ eyebrow: e.target.value })} />
                <Input value={row.title || ""} disabled={loading} placeholder="Choose Your Fund" onChange={(e) => setRow({ title: e.target.value })} />
                <Textarea value={row.description || ""} disabled={loading} onChange={(e) => setRow({ description: e.target.value })} />
                <ImageField
                  label="Image"
                  path={row.image?.path}
                  disabled={loading}
                  onUpload={onUploadImage}
                  onClear={(nextPath) => setRow({ image: { ...(row.image || {}), path: nextPath } })}
                />
              </div>
            )}
          />
        </Group>

        <Group value="waysToGive" title="Ways to Give">
          <EnabledRow enabled={waysToGive.enabled !== false} onChange={(v) => set("sections.waysToGive.enabled", v)} disabled={loading} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ways-title">Title</FieldLabel>
              <Input id="ways-title" value={waysToGive.title || ""} disabled={loading} onChange={(e) => set("sections.waysToGive.title", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ways-subtitle">Subtitle</FieldLabel>
              <Input id="ways-subtitle" value={waysToGive.subtitle || ""} disabled={loading} onChange={(e) => set("sections.waysToGive.subtitle", e.target.value)} />
            </Field>
          </div>
          <ObjectList
            items={waysToGive.cards}
            disabled={loading}
            max={6}
            blank={{ title: "", description: "", image: { path: "", alt: "" } }}
            addLabel="Add card"
            onChange={(next) => set("sections.waysToGive.cards", next)}
            renderRow={(row, setRow) => (
              <div className="space-y-2">
                <Input value={row.title || ""} disabled={loading} placeholder="Zakat" onChange={(e) => setRow({ title: e.target.value })} />
                <Textarea value={row.description || ""} disabled={loading} onChange={(e) => setRow({ description: e.target.value })} />
                <ImageField
                  label="Image"
                  path={row.image?.path}
                  disabled={loading}
                  onUpload={onUploadImage}
                  onClear={(nextPath) => setRow({ image: { ...(row.image || {}), path: nextPath } })}
                />
              </div>
            )}
          />
        </Group>

        <Group value="ctaBanner" title="CTA banner">
          <EnabledRow enabled={ctaBanner.enabled !== false} onChange={(v) => set("sections.ctaBanner.enabled", v)} disabled={loading} />
          <Field>
            <FieldLabel htmlFor="cta-title">Title</FieldLabel>
            <Input id="cta-title" value={ctaBanner.title || ""} disabled={loading} onChange={(e) => set("sections.ctaBanner.title", e.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="cta-description">Description</FieldLabel>
            <Textarea id="cta-description" value={ctaBanner.description || ""} disabled={loading} onChange={(e) => set("sections.ctaBanner.description", e.target.value)} />
          </Field>
          <ButtonFields prefix="Primary button" button={ctaBanner.primaryButton} disabled={loading} onChange={(patch) => set("sections.ctaBanner.primaryButton", { ...(ctaBanner.primaryButton || {}), ...patch })} />
          <ButtonFields prefix="Secondary button" button={ctaBanner.secondaryButton} disabled={loading} onChange={(patch) => set("sections.ctaBanner.secondaryButton", { ...(ctaBanner.secondaryButton || {}), ...patch })} />
          <ImageField label="Background image" path={ctaBanner.backgroundImage?.path} {...imageProps("sections.ctaBanner.backgroundImage")} />
        </Group>

        <Group value="header" title="Header">
          <Field>
            <FieldLabel>Navigation links</FieldLabel>
            <ObjectList
              items={header.navLinks}
              disabled={loading}
              max={10}
              blank={{ label: "", href: "", enabled: true }}
              addLabel="Add link"
              onChange={(next) => set("header.navLinks", next)}
              renderRow={(row, setRow) => (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <Input value={row.label || ""} disabled={loading} placeholder="Campaigns" onChange={(e) => setRow({ label: e.target.value })} />
                    <Input value={row.href || ""} disabled={loading} placeholder="/campaigns" onChange={(e) => setRow({ href: e.target.value })} />
                  </div>
                  <EnabledRow label="Show in menu" enabled={row.enabled !== false} onChange={(v) => setRow({ enabled: v })} disabled={loading} />
                </div>
              )}
            />
          </Field>

          <div className="rounded-lg bg-muted/50 p-3">
            <div className="mb-3 text-sm font-semibold text-foreground">Top promo bar</div>
            <EnabledRow enabled={noticeBar.enabled !== false} onChange={(v) => set("header.noticeBar.enabled", v)} disabled={loading} />
            <div className="mt-3">
              <ImageField label="Background image" path={noticeBar.backgroundImage?.path} {...imageProps("header.noticeBar.backgroundImage")} />
            </div>
            <div className="mt-3">
              <div className="mb-2 text-sm font-semibold text-foreground">Chips</div>
              <ObjectList
                items={noticeBar.chips}
                disabled={loading}
                max={3}
                blank={{ label: "", href: "" }}
                addLabel="Add chip"
                onChange={(next) => set("header.noticeBar.chips", next)}
                renderRow={(row, setRow) => (
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <Input value={row.label || ""} disabled={loading} placeholder="Ramadan Food Campaign 2026" onChange={(e) => setRow({ label: e.target.value })} />
                    <Input value={row.href || ""} disabled={loading} placeholder="/campaigns" onChange={(e) => setRow({ href: e.target.value })} />
                  </div>
                )}
              />
            </div>
          </div>
        </Group>

        <Group value="footer" title="Footer">
          <Field>
            <FieldLabel htmlFor="footer-mission">Mission text</FieldLabel>
            <Textarea id="footer-mission" value={footer.mission || ""} disabled={loading} onChange={(e) => set("footer.mission", e.target.value)} />
          </Field>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="footer-email">Contact email</FieldLabel>
              <Input id="footer-email" value={footer.contact?.email || ""} disabled={loading} onChange={(e) => set("footer.contact.email", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="footer-phone">Contact phone</FieldLabel>
              <Input id="footer-phone" value={footer.contact?.phone || ""} disabled={loading} onChange={(e) => set("footer.contact.phone", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="footer-address">Address</FieldLabel>
              <Input id="footer-address" value={footer.contact?.address || ""} disabled={loading} onChange={(e) => set("footer.contact.address", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="footer-tax-id">Tax-exempt ID</FieldLabel>
              <Input id="footer-tax-id" value={footer.contact?.taxId || ""} disabled={loading} onChange={(e) => set("footer.contact.taxId", e.target.value)} />
            </Field>
          </div>
          <Field>
            <FieldLabel>Social links</FieldLabel>
            <ObjectList
              items={footer.socials}
              disabled={loading}
              max={10}
              blank={{ label: "", href: "" }}
              addLabel="Add social"
              onChange={(next) => set("footer.socials", next)}
              renderRow={(row, setRow) => (
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <Input value={row.label || ""} disabled={loading} placeholder="Facebook" onChange={(e) => setRow({ label: e.target.value })} />
                  <Input value={row.href || ""} disabled={loading} placeholder="https://..." onChange={(e) => setRow({ href: e.target.value })} />
                </div>
              )}
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="newsletter-title">Newsletter title</FieldLabel>
              <Input id="newsletter-title" value={footer.newsletter?.title || ""} disabled={loading} onChange={(e) => set("footer.newsletter.title", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="newsletter-subtitle">Newsletter subtitle</FieldLabel>
              <Input id="newsletter-subtitle" value={footer.newsletter?.subtitle || ""} disabled={loading} onChange={(e) => set("footer.newsletter.subtitle", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="newsletter-button">Newsletter button</FieldLabel>
              <Input id="newsletter-button" value={footer.newsletter?.buttonLabel || ""} disabled={loading} onChange={(e) => set("footer.newsletter.buttonLabel", e.target.value)} />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="footer-copyright">Copyright name</FieldLabel>
            <Input id="footer-copyright" value={footer.copyrightName || ""} disabled={loading} onChange={(e) => set("footer.copyrightName", e.target.value)} placeholder="HC USA" />
          </Field>
        </Group>
      </Accordion>

      <div className="mt-6">
        <Button onClick={onSave} disabled={saving || loading} className="gap-2">
          <Save />
          Save Changes
        </Button>
      </div>
    </SettingsSectionCard>
  );
};

export default HomepageTab;
