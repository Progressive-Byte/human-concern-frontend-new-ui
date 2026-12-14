"use client";

import { cn } from "cn";

/**
 * A labelled feature group inside a builder section. Uses space and type for hierarchy, so it
 * does not add another bordered card around its content.
 */
export function SettingsGroup({ title, description, aside, children, className }) {
  const hasHeader = Boolean(title || description || aside);

  return (
    <section className={cn("space-y-2.5", className)}>
      {hasHeader ? (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <h3 className="text-sm font-semibold text-foreground">{title}</h3> : null}
            {description ? (
              <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {aside ? <div className="shrink-0">{aside}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** A parent setting: label and description on the left, its control on the right. */
export function SettingsRow({ title, description, control, className }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 py-3", className)}>
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{title}</div>
        {description ? (
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {control ? <div className="shrink-0 pt-0.5">{control}</div> : null}
    </div>
  );
}

/** A run of parent settings separated by a thin divider instead of a border per row. */
export function SettingsRows({ children, className }) {
  return <div className={cn("divide-y divide-border", className)}>{children}</div>;
}

/**
 * Options that exist only because a parent toggle is on. The tinted, borderless surface tells
 * the admin "this is nested", which a second card with its own border cannot.
 */
export function DependentBlock({ title, hint, children, className }) {
  return (
    <div className={cn("rounded-lg bg-muted/50 p-3 sm:p-3.5", className)}>
      {title || hint ? (
        <div className="mb-2.5">
          {title ? <div className="text-xs font-semibold text-foreground">{title}</div> : null}
          {hint ? <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{hint}</p> : null}
        </div>
      ) : null}
      <div className="space-y-3">{children}</div>
    </div>
  );
}
