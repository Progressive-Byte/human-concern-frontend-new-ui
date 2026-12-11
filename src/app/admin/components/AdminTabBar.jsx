"use client";

import Link from "next/link";

const BASE =
  "relative -mb-px inline-flex shrink-0 items-center whitespace-nowrap pb-3 text-sm font-semibold transition-colors duration-200 after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:origin-center after:rounded-full after:transition-all after:duration-200";
const ACTIVE = "text-foreground after:scale-x-100 after:bg-foreground";
const IDLE =
  "text-muted-foreground after:scale-x-0 after:bg-border hover:text-foreground hover:after:scale-x-50";

const AdminTabBar = ({ items = [], value, onChange, ariaLabel }) => {
  const usesLinks = items.some((item) => item.href);
  const Wrapper = usesLinks ? "nav" : "div";

  return (
    <Wrapper
      aria-label={ariaLabel}
      role={usesLinks ? undefined : "group"}
      className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-border"
    >
      {items.map((item) => {
        const active = item.value === value;
        const className = `${BASE} ${active ? ACTIVE : IDLE}`;

        if (item.href) {
          return (
            <Link
              key={item.value}
              href={item.href}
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
            aria-pressed={active}
            onClick={() => onChange?.(item.value)}
            className={className}
          >
            {item.label}
          </button>
        );
      })}
    </Wrapper>
  );
};

export default AdminTabBar;
