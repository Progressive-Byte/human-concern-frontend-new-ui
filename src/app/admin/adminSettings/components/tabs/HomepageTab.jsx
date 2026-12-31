"use client";

import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Home, Plus, Save, X } from "lucide-react";
import { HOMEPAGE_DEFAULTS, resolveHomepageImage } from "@/utils/homepageDefaults";
import { getHomepageErrors, sectionOfPath } from "../../homepageValidation";
import SettingsSectionCard from "../SettingsSectionCard";
import ZakatFormField from "../ZakatFormField";
import AdminSelect from "@/app/admin/components/AdminSelect";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const DEFAULT_SECTIONS = HOMEPAGE_DEFAULTS.sections;

/** Reads a nested path (dot notation) from a plain object. */
function getIn(obj, path) {
  return String(path).split(".").reduce((o, k) => (o ? o[k] : undefined), obj);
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

function Group({ value, title, hidden = false, children }) {
  return (
    <AccordionItem value={value} className="rounded-lg border px-4">
      <AccordionTrigger>
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-sm font-semibold text-foreground">{title}</span>
          {hidden ? <Badge variant="secondary">Hidden</Badge> : null}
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

/** One labelled text input. `error` shows under the field. In a compact list the column title replaces the label on wide screens. */
function TextField({ label, value, onChange, disabled, placeholder, error, multiline = false, compact = false }) {
  const id = useId();
  const Control = multiline ? Textarea : Input;
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id} className={compact ? "md:hidden" : undefined}>{label}</FieldLabel>
      <Control
        id={id}
        aria-label={compact ? label : undefined}
        value={value || ""}
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? <p id={`${id}-error`} className="m-0 text-xs text-destructive">{error}</p> : null}
    </Field>
  );
}

function ImageField({ label, path, defaultPath = "", size, disabled, onUpload, onChange }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const src = resolveHomepageImage({ path });
  // Bundled images live in /images/, so only an uploaded one can be reset.
  const canReset = Boolean(path) && path !== defaultPath && !path.startsWith("/images/");

  async function pick(file) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const next = await onUpload?.(file);
      if (next) onChange?.(next);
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
      <div className="flex flex-wrap items-center gap-3">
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
        {canReset ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange?.(defaultPath)} disabled={disabled || busy}>
            {defaultPath ? "Use default" : "Remove"}
          </Button>
        ) : null}
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        JPG, PNG or WebP, up to 2 MB.{size ? ` Best size: about ${size} px.` : ""}
      </div>
      {error ? <div className="mt-2 text-xs text-destructive">{error}</div> : null}
    </div>
  );
}

/** Add / remove / reorder actions for a list, with undo for the last removed row. */
function useListActions(items, onChange, max) {
  const list = Array.isArray(items) ? items : [];
  const [removed, setRemoved] = useState(null);
  const canAdd = !max || list.length < max;

  return {
    list,
    canAdd,
    removed: canAdd ? removed : null,
    setRow: (i, row) => onChange(list.map((x, k) => (k === i ? row : x))),
    add: (row) => onChange([...list, row]),
    move: (i, dir) => {
      const next = [...list];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      onChange(next);
    },
    remove: (i) => {
      setRemoved({ row: list[i], index: i });
      onChange(list.filter((_, k) => k !== i));
    },
    undo: () => {
      const next = [...list];
      next.splice(Math.min(removed.index, next.length), 0, removed.row);
      setRemoved(null);
      onChange(next);
    },
  };
}

function RowActions({ actions, index, name, disabled }) {
  const rowName = `${name.toLowerCase()} ${index + 1}`;
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button type="button" variant="outline" size="icon" disabled={disabled || index === 0} onClick={() => actions.move(index, -1)} aria-label={`Move ${rowName} up`}>
        <ArrowUp />
      </Button>
      <Button type="button" variant="outline" size="icon" disabled={disabled || index === actions.list.length - 1} onClick={() => actions.move(index, 1)} aria-label={`Move ${rowName} down`}>
        <ArrowDown />
      </Button>
      <Button type="button" variant="outline" size="icon" className="ml-3 text-destructive" disabled={disabled} onClick={() => actions.remove(index)} aria-label={`Remove ${rowName}`}>
        <X />
      </Button>
    </div>
  );
}

function ListFooter({ actions, name, disabled, onAdd }) {
  return (
    <>
      <div role="status">
        {actions.removed ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm text-foreground">
            {name} removed.
            <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={actions.undo}>
              Undo
            </Button>
          </div>
        ) : null}
      </div>
      {actions.canAdd ? (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onAdd} className="gap-1">
          <Plus />
          Add {name.toLowerCase()}
        </Button>
      ) : null}
    </>
  );
}

/** A list of plain text rows. */
function BadgeList({ items, disabled, onChange, max = 6 }) {
  const actions = useListActions(items, onChange, max);
  return (
    <div className="space-y-2">
      {actions.list.map((badge, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input value={badge} disabled={disabled} aria-label={`Badge ${i + 1}`} onChange={(e) => actions.setRow(i, e.target.value)} />
          <RowActions actions={actions} index={i} name="Badge" disabled={disabled} />
        </div>
      ))}
      <ListFooter actions={actions} name="Badge" disabled={disabled} onAdd={() => actions.add("")} />
    </div>
  );
}

/** A list of short rows: one line each on wide screens, with the column titles shown once. */
function CompactList({ items, disabled, onChange, blank, name, max, columns, gridClass, renderRow }) {
  const actions = useListActions(items, onChange, max);
  return (
    <div className="space-y-2">
      {actions.list.length ? (
        <div aria-hidden="true" className="hidden gap-2 text-xs font-semibold text-muted-foreground md:flex">
          <div className={`grid flex-1 gap-2 ${gridClass}`}>
            {columns.map((column) => <span key={column}>{column}</span>)}
          </div>
          {/* Same width as the row buttons. */}
          <span className="w-29 shrink-0" />
        </div>
      ) : null}
      {actions.list.map((row, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3 md:flex-row md:bg-transparent md:p-0">
          <div className={`grid min-w-0 flex-1 gap-2 ${gridClass}`}>
            {renderRow(row || {}, (patch) => actions.setRow(i, { ...(row || {}), ...patch }), i)}
          </div>
          <div className="self-end md:self-start">
            <RowActions actions={actions} index={i} name={name} disabled={disabled} />
          </div>
        </div>
      ))}
      <ListFooter actions={actions} name={name} disabled={disabled} onAdd={() => actions.add({ ...blank })} />
    </div>
  );
}

/** A list of object rows. */
function ObjectList({ items, disabled, onChange, blank, name, max, renderRow }) {
  const actions = useListActions(items, onChange, max);
  return (
    <div className="space-y-3">
      {actions.list.map((row, i) => (
        <div key={i} className="rounded-lg bg-muted/50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">{name} {i + 1}</span>
            <RowActions actions={actions} index={i} name={name} disabled={disabled} />
          </div>
          {renderRow(row || {}, (patch) => actions.setRow(i, { ...(row || {}), ...patch }), i)}
        </div>
      ))}
      <ListFooter actions={actions} name={name} disabled={disabled} onAdd={() => actions.add({ ...blank })} />
    </div>
  );
}

function ButtonFields({ prefix, button, onChange, disabled, linkError }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label={`${prefix} text`} value={button?.label} disabled={disabled} onChange={(label) => onChange({ label })} />
      <TextField label={`${prefix} link`} value={button?.href} disabled={disabled} error={linkError} onChange={(href) => onChange({ href })} />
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

const HomepageTab = ({ value, onChange, loading, saving, dirty, onSave, onUploadImage }) => {
  const rootRef = useRef(null);
  const [openGroups, setOpenGroups] = useState(["hero"]);
  const [checked, setChecked] = useState(false);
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
    path: getIn(homepage, path)?.path,
    defaultPath: getIn(HOMEPAGE_DEFAULTS, path)?.path,
    disabled: loading,
    onUpload: onUploadImage,
    onChange: (nextPath) => set(`${path}.path`, nextPath),
  });

  // Errors show after the first Save click, then clear as each field is fixed.
  const errors = checked ? getHomepageErrors(homepage) : {};
  const errorCount = Object.keys(errors).length;

  function handleSave() {
    const paths = Object.keys(getHomepageErrors(homepage));
    if (!paths.length) {
      setChecked(false);
      onSave?.();
      return;
    }
    setChecked(true);
    setOpenGroups((prev) => [...new Set([...prev, ...paths.map(sectionOfPath)])]);
    // Wait for the closed sections to open, then go to the first field with a problem.
    setTimeout(() => {
      const field = rootRef.current?.querySelector('[aria-invalid="true"]');
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    }, 300);
  }

  let saveStatus = dirty ? "You have unsaved changes." : "No unsaved changes.";
  if (errorCount) saveStatus = `Fix ${errorCount} ${errorCount === 1 ? "field" : "fields"} before you save.`;

  return (
    <div ref={rootRef} className="space-y-4 [--input:#8A8A8A] dark:[--input:oklch(1_0_0/45%)]">
      <SettingsSectionCard
        icon={<Home className="size-5" />}
        title="Homepage"
        subtitle="Edit the landing page content, images and layout"
      >
        <p className="mt-0 mb-4 text-sm text-muted-foreground">
          If you leave a default text or list empty, the default content comes back after you save. To hide a section, switch it off.
        </p>
        <Accordion multiple value={openGroups} onValueChange={setOpenGroups} className="space-y-3">
          <Group value="header" title="Header">
            <Field>
              <FieldLabel>Navigation links</FieldLabel>
              <CompactList
                items={header.navLinks}
                disabled={loading}
                max={10}
                blank={{ label: "", href: "", enabled: true }}
                name="Link"
                onChange={(next) => set("header.navLinks", next)}
                columns={["Link name", "Link address", "Show"]}
                gridClass="md:grid-cols-[1fr_1fr_3rem]"
                renderRow={(row, setRow, i) => (
                  <>
                    <TextField compact label="Link name" value={row.label} disabled={loading} placeholder="Campaigns" error={errors[`header.navLinks.${i}.label`]} onChange={(label) => setRow({ label })} />
                    <TextField compact label="Link address" value={row.href} disabled={loading} placeholder="/campaigns" error={errors[`header.navLinks.${i}.href`]} onChange={(href) => setRow({ href })} />
                    <div className="flex h-8 items-center gap-3">
                      <span className="text-sm font-medium text-foreground md:hidden">Show in menu</span>
                      <Switch aria-label={`Show ${row.label || `link ${i + 1}`} in menu`} checked={row.enabled !== false} onCheckedChange={(enabled) => setRow({ enabled })} disabled={loading} />
                    </div>
                  </>
                )}
              />
            </Field>

            <div className="rounded-lg border p-3">
              <div className="mb-3 text-sm font-semibold text-foreground">Top promo bar</div>
              <EnabledRow label="Show promo bar" enabled={noticeBar.enabled !== false} onChange={(v) => set("header.noticeBar.enabled", v)} disabled={loading} />
              <div className="mt-3">
                <ImageField label="Background image" size="1920 × 90" {...imageProps("header.noticeBar.backgroundImage")} />
              </div>
              <div className="mt-3">
                <div className="mb-2 text-sm font-semibold text-foreground">Promo labels</div>
                <CompactList
                  items={noticeBar.chips}
                  disabled={loading}
                  max={3}
                  blank={{ label: "", href: "" }}
                  name="Promo label"
                  onChange={(next) => set("header.noticeBar.chips", next)}
                  columns={["Label text", "Link address (optional)"]}
                  gridClass="md:grid-cols-2"
                  renderRow={(row, setRow, i) => (
                    <>
                      <TextField compact label="Label text" value={row.label} disabled={loading} placeholder="Ramadan Food Campaign 2026" error={errors[`header.noticeBar.chips.${i}.label`]} onChange={(label) => setRow({ label })} />
                      <TextField compact label="Link address (optional)" value={row.href} disabled={loading} placeholder="/campaigns" error={errors[`header.noticeBar.chips.${i}.href`]} onChange={(href) => setRow({ href })} />
                    </>
                  )}
                />
              </div>
            </div>
          </Group>

          <Group value="hero" title="Top banner" hidden={hero.enabled === false}>
            <EnabledRow enabled={hero.enabled !== false} onChange={(v) => set("sections.hero.enabled", v)} disabled={loading} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="hero-title">Title (first part)</FieldLabel>
                <Input id="hero-title" value={hero.title || ""} disabled={loading} onChange={(e) => set("sections.hero.title", e.target.value)} placeholder="Give with" />
              </Field>
              <Field>
                <FieldLabel htmlFor="hero-title-accent">Title (second part, italic)</FieldLabel>
                <Input id="hero-title-accent" value={hero.titleAccent || ""} disabled={loading} onChange={(e) => set("sections.hero.titleAccent", e.target.value)} placeholder="Purpose. Transform lives." />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="hero-subtitle">Subtitle</FieldLabel>
              <Textarea id="hero-subtitle" value={hero.subtitle || ""} disabled={loading} onChange={(e) => set("sections.hero.subtitle", e.target.value)} />
            </Field>
            <ButtonFields prefix="Primary button" button={hero.primaryButton} linkError={errors["sections.hero.primaryButton.href"]} disabled={loading} onChange={(patch) => set("sections.hero.primaryButton", { ...(hero.primaryButton || {}), ...patch })} />
            <ButtonFields prefix="Secondary button" button={hero.secondaryButton} linkError={errors["sections.hero.secondaryButton.href"]} disabled={loading} onChange={(patch) => set("sections.hero.secondaryButton", { ...(hero.secondaryButton || {}), ...patch })} />
            <ImageField label="Background image" size="1920 × 1090" {...imageProps("sections.hero.backgroundImage")} />
            <Field>
              <FieldLabel>Trust badges</FieldLabel>
              <BadgeList items={hero.trustBadges} disabled={loading} onChange={(next) => set("sections.hero.trustBadges", next)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="hero-video">Video URL (YouTube)</FieldLabel>
              <Input id="hero-video" value={hero.videoUrl || ""} disabled={loading} onChange={(e) => set("sections.hero.videoUrl", e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
            </Field>
          </Group>

          <Group value="stats" title="Statistics" hidden={stats.enabled === false}>
            <EnabledRow enabled={stats.enabled !== false} onChange={(v) => set("sections.stats.enabled", v)} disabled={loading} />
            <CompactList
              items={stats.items}
              disabled={loading}
              max={6}
              blank={{ value: "", label: "", icon: "" }}
              name="Statistic"
              onChange={(next) => set("sections.stats.items", next)}
              columns={["Number", "Text", "Icon"]}
              gridClass="md:grid-cols-3"
              renderRow={(row, setRow, i) => (
                <>
                  <TextField compact label="Number" value={row.value} disabled={loading} placeholder="$2.4M+" onChange={(value) => setRow({ value })} />
                  <TextField compact label="Text" value={row.label} disabled={loading} placeholder="Active Donors" onChange={(label) => setRow({ label })} />
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor={`stat-icon-${i}`} className="md:hidden">Icon</FieldLabel>
                    <AdminSelect
                      id={`stat-icon-${i}`}
                      ariaLabel="Icon"
                      value={row.icon || ""}
                      onChange={(icon) => setRow({ icon })}
                      options={STAT_ICONS}
                      disabled={loading}
                      className="w-full"
                    />
                  </Field>
                </>
              )}
            />
          </Group>

          <Group value="featured" title="Featured Campaigns" hidden={featured.enabled === false}>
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
              <TextField label="Button text" value={featured.ctaLabel} disabled={loading} onChange={(v) => set("sections.featured.ctaLabel", v)} />
              <TextField label="Button link" value={featured.ctaHref} disabled={loading} error={errors["sections.featured.ctaHref"]} onChange={(v) => set("sections.featured.ctaHref", v)} />
            </div>
          </Group>

          <Group value="sharedLove" title="#Sharedlove photos" hidden={sharedLove.enabled === false}>
            <EnabledRow enabled={sharedLove.enabled !== false} onChange={(v) => set("sections.sharedLove.enabled", v)} disabled={loading} />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="shared-eyebrow">Small text above title</FieldLabel>
                <Input id="shared-eyebrow" value={sharedLove.eyebrow || ""} disabled={loading} onChange={(e) => set("sections.sharedLove.eyebrow", e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="shared-title">Title</FieldLabel>
                <Input id="shared-title" value={sharedLove.title || ""} disabled={loading} onChange={(e) => set("sections.sharedLove.title", e.target.value)} />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <ImageField key={i} label={`Photo ${i + 1}`} {...imageProps(`sections.sharedLove.images.${i}`)} />
              ))}
            </div>
            <div className="text-xs text-muted-foreground">
              The website always shows 9 photos. Each place has a different shape, so check the homepage after you save.
            </div>
          </Group>

          <Group value="howItWorks" title="How It Works" hidden={howItWorks.enabled === false}>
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
            <ImageField label="Section background" size="1920 × 780" {...imageProps("sections.howItWorks.backgroundImage")} />
            <ObjectList
              items={howItWorks.steps}
              disabled={loading}
              max={6}
              blank={{ eyebrow: "", title: "", description: "", image: { path: "", alt: "" } }}
              name="Step"
              onChange={(next) => set("sections.howItWorks.steps", next)}
              renderRow={(row, setRow, i) => (
                <div className="space-y-2">
                  <TextField label="Small text above title" value={row.eyebrow} disabled={loading} placeholder="Sign up &" onChange={(eyebrow) => setRow({ eyebrow })} />
                  <TextField label="Title" value={row.title} disabled={loading} placeholder="Choose Your Fund" onChange={(title) => setRow({ title })} />
                  <TextField label="Description" value={row.description} disabled={loading} onChange={(description) => setRow({ description })} multiline />
                  <ImageField
                    label="Image"
                    size="840 × 450"
                    path={row.image?.path}
                    defaultPath={DEFAULT_SECTIONS.howItWorks.steps[i]?.image.path}
                    disabled={loading}
                    onUpload={onUploadImage}
                    onChange={(path) => setRow({ image: { ...(row.image || {}), path } })}
                  />
                </div>
              )}
            />
          </Group>

          <Group value="waysToGive" title="Ways to Give" hidden={waysToGive.enabled === false}>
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
              name="Card"
              onChange={(next) => set("sections.waysToGive.cards", next)}
              renderRow={(row, setRow, i) => (
                <div className="space-y-2">
                  <TextField label="Title" value={row.title} disabled={loading} placeholder="Zakat" onChange={(title) => setRow({ title })} />
                  <TextField label="Description" value={row.description} disabled={loading} onChange={(description) => setRow({ description })} multiline />
                  <ImageField
                    label="Image"
                    path={row.image?.path}
                    defaultPath={DEFAULT_SECTIONS.waysToGive.cards[i]?.image.path}
                    disabled={loading}
                    onUpload={onUploadImage}
                    onChange={(path) => setRow({ image: { ...(row.image || {}), path } })}
                  />
                </div>
              )}
            />
          </Group>

          <Group value="ctaBanner" title="Donate banner" hidden={ctaBanner.enabled === false}>
            <EnabledRow enabled={ctaBanner.enabled !== false} onChange={(v) => set("sections.ctaBanner.enabled", v)} disabled={loading} />
            <Field>
              <FieldLabel htmlFor="cta-title">Title</FieldLabel>
              <Input id="cta-title" value={ctaBanner.title || ""} disabled={loading} onChange={(e) => set("sections.ctaBanner.title", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="cta-description">Description</FieldLabel>
              <Textarea id="cta-description" value={ctaBanner.description || ""} disabled={loading} onChange={(e) => set("sections.ctaBanner.description", e.target.value)} />
            </Field>
            <ButtonFields prefix="Primary button" button={ctaBanner.primaryButton} linkError={errors["sections.ctaBanner.primaryButton.href"]} disabled={loading} onChange={(patch) => set("sections.ctaBanner.primaryButton", { ...(ctaBanner.primaryButton || {}), ...patch })} />
            <ButtonFields prefix="Secondary button" button={ctaBanner.secondaryButton} linkError={errors["sections.ctaBanner.secondaryButton.href"]} disabled={loading} onChange={(patch) => set("sections.ctaBanner.secondaryButton", { ...(ctaBanner.secondaryButton || {}), ...patch })} />
            <ImageField label="Background image" size="1920 × 600" {...imageProps("sections.ctaBanner.backgroundImage")} />
          </Group>

          <Group value="zakat" title="Zakat calculator">
            <ZakatFormField
              value={homepage.zakat?.formId || ""}
              disabled={loading}
              onChange={(formId) => set("zakat.formId", formId)}
            />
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
              <CompactList
                items={footer.socials}
                disabled={loading}
                max={10}
                blank={{ label: "", href: "" }}
                name="Social link"
                onChange={(next) => set("footer.socials", next)}
                columns={["Site name", "Link address"]}
                gridClass="md:grid-cols-2"
                renderRow={(row, setRow, i) => (
                  <>
                    <TextField compact label="Site name" value={row.label} disabled={loading} placeholder="Facebook" error={errors[`footer.socials.${i}.label`]} onChange={(label) => setRow({ label })} />
                    <TextField compact label="Link address" value={row.href} disabled={loading} placeholder="https://..." error={errors[`footer.socials.${i}.href`]} onChange={(href) => setRow({ href })} />
                  </>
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
      </SettingsSectionCard>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-3 shadow-lg">
        <span role="status" className={`text-sm ${errorCount ? "text-destructive" : "text-muted-foreground"}`}>
          {saveStatus}
        </span>
        <Button onClick={handleSave} disabled={saving || loading || !dirty} className="gap-2">
          <Save />
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </div>
    </div>
  );
};

export default HomepageTab;
