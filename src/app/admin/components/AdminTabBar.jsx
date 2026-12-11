"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const BASE =
  "relative -mb-px inline-flex shrink-0 items-center whitespace-nowrap pb-3 text-sm font-semibold transition-colors duration-200 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-center after:scale-x-0 after:rounded-full after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none";
const ACTIVE = "text-foreground";
const IDLE =
  "text-muted-foreground after:bg-border hover:text-foreground hover:after:scale-x-50";

const AdminTabBar = ({ items = [], value, onChange, ariaLabel }) => {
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

  function handleKeyDown(event, index) {
    if (usesLinks) return;

    let nextIndex = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % items.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = items.length - 1;
    if (nextIndex === null) return;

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
      className="relative flex flex-nowrap items-center gap-x-6 overflow-x-auto border-b border-border [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item, index) => {
        const active = item.value === value;
        const className = `${BASE} ${active ? ACTIVE : IDLE}`;

        if (item.href) {
          return (
            <Link
              key={item.value}
              href={item.href}
              data-active={active}
              aria-current={active ? "page" : undefined}
              className={className}
            >
              {item.label}
            </Link>
          );
        }

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            data-active={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange?.(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={className}
          >
            {item.label}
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
