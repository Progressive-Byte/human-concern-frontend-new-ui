"use client";

import { useEffect, useRef, useState } from "react";

export const ANALYTICS_SECTIONS = [
  { id: "analytics-overview", label: "Overview" },
  { id: "analytics-designations", label: "Funds & campaigns" },
  { id: "analytics-devices", label: "Devices" },
  { id: "analytics-recurring", label: "Recurring Plans" },
  { id: "analytics-day-time", label: "Day and Time" },
  { id: "analytics-source", label: "Source" },
  { id: "analytics-payment-methods", label: "Payment Methods" },
  { id: "analytics-geo", label: "Geo" },
];

const AnalyticsSectionNav = ({ className = "" }) => {
  const [activeId, setActiveId] = useState(ANALYTICS_SECTIONS[0].id);
  const navRef = useRef(null);

  useEffect(() => {
    const sections = ANALYTICS_SECTIONS.map((section) => document.getElementById(section.id)).filter(Boolean);
    if (!sections.length) return undefined;

    const container = sections[0].closest(".overflow-y-auto");
    const target = container || window;
    const threshold = 160;

    const update = () => {
      if (container) {
        const maxScroll = container.scrollHeight - container.clientHeight;
        if (maxScroll > 0 && container.scrollTop >= maxScroll - 4) {
          setActiveId(sections[sections.length - 1].id);
          return;
        }
        const containerTop = container.getBoundingClientRect().top;
        let current = sections[0].id;
        for (const el of sections) {
          const top = el.getBoundingClientRect().top - containerTop;
          if (top <= threshold) current = el.id;
        }
        setActiveId(current);
        return;
      }
      let current = sections[0].id;
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= threshold) current = el.id;
      }
      setActiveId(current);
    };

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector('[data-active="true"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const left = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? "auto" : "smooth" });
  }, [activeId]);

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
    }
  }

  return (
    <nav aria-label="Analytics sections" className={className}>
      <div className="mb-1.5 hidden px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground xl:block">
        Sections
      </div>
      <ul ref={navRef} className="hc-mini-scroll flex gap-1 overflow-x-auto pb-1 xl:flex-col xl:overflow-visible xl:pb-0">
        {ANALYTICS_SECTIONS.map((section) => {
          const isActive = activeId === section.id;
          return (
            <li key={section.id} className="shrink-0">
              <button
                type="button"
                data-active={isActive}
                onClick={() => scrollToSection(section.id)}
                className={`w-full whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  isActive
                    ? "bg-muted font-semibold text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {section.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default AnalyticsSectionNav;
