"use client";

import { useEffect, useState } from "react";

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

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: 0 }
    );
    ANALYTICS_SECTIONS.forEach((section) => {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
    }
  }

  return (
    <nav aria-label="Analytics sections" className={className}>
      <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Sections
      </div>
      <ul className="hc-mini-scroll flex gap-1 overflow-x-auto pb-1 xl:flex-col xl:overflow-visible xl:pb-0">
        {ANALYTICS_SECTIONS.map((section) => {
          const isActive = activeId === section.id;
          return (
            <li key={section.id} className="shrink-0">
              <button
                type="button"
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
