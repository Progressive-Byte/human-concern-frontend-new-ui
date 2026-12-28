"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const BASE =
  "relative -mb-px inline-flex shrink-0 items-center whitespace-nowrap pb-3 text-[13px] font-semibold transition-colors duration-200 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-center after:scale-x-0 after:rounded-full after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none";
const ACTIVE = "text-foreground";
const IDLE =
  "text-muted-foreground after:bg-border hover:text-foreground hover:after:scale-x-50";

const AdminTabBar = ({ items = [], value, onChange, ariaLabel, idPrefix = "" }) => {
  const barRef = useRef(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });
  const usesLinks = items.some((item) => item.href);

  useEffect(() => {
    const bar = barRef.current;
    const activeEl = bar?.querySelector('[data-active="true"]');

    if (!bar || !activeEl) {
      setIndicator({ left: 0, width: 0, ready: false });
      return undefined;
    }

    const update = () => {
      const next = { left: activeEl.offsetLeft, width: activeEl.offsetWidth, ready: true };
      setIndicator((prev) =>
        prev.left === next.left && prev.width === next.width && prev.ready === next.ready ? prev : next
      );
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    observer.observe(activeEl);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [value, items.length]);

  useEffect(() => {
    const bar = barRef.current;
    const activeEl = bar?.querySelector('[data-active="true"]');
    if (!bar || !activeEl || bar.scrollWidth <= bar.clientWidth) return;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    activeEl.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [value]);

  function nextEnabledIndex(from, direction) {
    for (let step = 1; step <= items.length; step += 1) {
      const idx = (from + direction * step + items.length) % items.length;
      if (!items[idx]?.disabled) return idx;
    }
    return null;
  }

  function handleKeyDown(event, index) {
    if (usesLinks) return;

    let nextIndex = null;
    if (event.key === "ArrowRight") nextIndex = nextEnabledIndex(index, 1);
    else if (event.key === "ArrowLeft") nextIndex = nextEnabledIndex(index, -1);
    else if (event.key === "Home") nextIndex = items.findIndex((item) => !item.disabled);
    else if (event.key === "End") {
      for (let i = items.length - 1; i >= 0; i -= 1) {
        if (!items[i]?.disabled) {
          nextIndex = i;
          break;
        }
      }
    }
    if (nextIndex === null || nextIndex < 0) return;

    event.preventDefault();
    onChange?.(items[nextIndex].value);
    barRef.current?.querySelectorAll('[role="tab"]')[nextIndex]?.focus();
  }

  const Wrapper = usesLinks ? "nav" : "div";

  return (
    <Wrapper
      ref={barRef}
      aria-label={ariaLabel}
      role={usesLinks ? undefined : "tablist"}
      className="hc-mini-scroll relative flex flex-nowrap items-center gap-x-6 overflow-x-auto border-b border-border pb-1"
    >
      {items.map((item, index) => {
        const active = item.value === value;
        const disabled = Boolean(item.disabled);
        const className = `${BASE} ${active ? ACTIVE : IDLE} ${
          disabled ? "cursor-not-allowed text-muted-foreground/60 hover:after:scale-x-0" : ""
        }`;

        if (item.href) {
          return (
            <Link
              key={item.value}
              id={idPrefix ? `${idPrefix}-tab-${item.value}` : undefined}
              href={item.href}
              data-active={active}
              aria-current={active ? "page" : undefined}
              className={className}
            >
              {item.label}
            </Link>
          );
        }

        if (disabled) {
          const hint = item.disabledHint || "Fill Basics first to unlock";
          return (
            <TooltipProvider key={item.value} delay={150}>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span
                      id={idPrefix ? `${idPrefix}-tab-${item.value}` : undefined}
                      role="tab"
                      aria-selected={false}
                      aria-disabled="true"
                      data-disabled="true"
                      tabIndex={-1}
                      className={`${className} inline-flex cursor-not-allowed items-center gap-1.5`}
                    >
                      <Lock className="size-3.5" aria-hidden="true" />
                      {item.label}
                    </span>
                  }
                />
                <TooltipContent side="top" className="max-w-xs">{hint}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        }

        return (
          <button
            key={item.value}
            id={idPrefix ? `${idPrefix}-tab-${item.value}` : undefined}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={idPrefix ? `${idPrefix}-panel-${item.value}` : undefined}
            data-active={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange?.(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={className}
          >
            {item.label}
            {item.badge ? (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-[11px] font-medium text-muted-foreground">
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}

      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-10 h-[3px] rounded-full bg-foreground transition-[width,transform,opacity] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
        style={{
          width: `${indicator.width}px`,
          transform: `translateX(${indicator.left}px)`,
          opacity: indicator.ready ? 1 : 0,
        }}
      />
    </Wrapper>
  );
};

export default AdminTabBar;
