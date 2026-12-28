"use client";

import { Info } from "lucide-react";
import { cn } from "cn";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import useToggleRow from "./useToggleRow";

export function InfoHint({ text, label = "More info", as = "button" }) {
  if (!text) return null;
  const triggerProps = {
    "aria-label": label,
    onClick: (event) => event.stopPropagation(),
    onKeyDown: (event) => event.stopPropagation(),
    className:
      "inline-flex size-5 shrink-0 cursor-help items-center justify-center rounded-full text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
  };
  const trigger =
    as === "span" ? (
      <span role="button" tabIndex={0} {...triggerProps}>
        <Info className="size-3.5" aria-hidden="true" />
      </span>
    ) : (
      <button type="button" {...triggerProps}>
        <Info className="size-3.5" aria-hidden="true" />
      </button>
    );
  return (
    <TooltipProvider delay={100}>
      <Tooltip>
        <TooltipTrigger render={trigger} />
        <TooltipContent className="max-w-xs">{text}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * A labelled feature group inside a builder section. Uses space and type for hierarchy, so it
 * does not add another bordered card around its content.
 */
export function SettingsGroup({ title, description, info, aside, children, className }) {
  const hasHeader = Boolean(title || description || aside);

  return (
    <section className={cn("space-y-2.5", className)}>
      {hasHeader ? (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                {title}
                {info ? <InfoHint text={info} label={typeof title === "string" ? `About ${title}` : "More info"} /> : null}
              </h3>
            ) : null}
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
export function SettingsRow({ title, description, info, control, className }) {
  const { rowRef, onRowClick } = useToggleRow();
  const clickable = control?.type === Switch && !control?.props?.disabled;

  return (
    <div
      ref={rowRef}
      onClick={onRowClick}
      className={cn(
        "flex items-start justify-between gap-4 py-3",
        clickable && "cursor-pointer",
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          {title}
          {info ? <InfoHint text={info} label={`About ${title}`} /> : null}
        </div>
        {description ? (
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {control ? <div className="shrink-0 pt-0.5">{control}</div> : null}
    </div>
  );
}

/** A custom-styled row whose empty space toggles the switch inside it. */
export function ToggleClickArea({ className, disabled = false, children }) {
  const { rowRef, onRowClick } = useToggleRow();

  return (
    <div
      ref={rowRef}
      onClick={onRowClick}
      className={cn(!disabled && "cursor-pointer", className)}
    >
      {children}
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
        <div className="mb-2.5 flex items-center gap-1.5">
          {title ? <div className="text-xs font-semibold text-foreground">{title}</div> : null}
          {hint ? <InfoHint text={hint} label={title ? `About ${title}` : "More info"} /> : null}
        </div>
      ) : null}
      <div className="space-y-3">{children}</div>
    </div>
  );
}
