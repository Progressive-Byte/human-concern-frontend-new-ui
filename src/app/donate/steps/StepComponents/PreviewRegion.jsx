"use client";

import { createContext, useContext } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const PreviewUpdateContext = createContext(new Set());

export function PreviewUpdateProvider({ updating, children }) {
  return (
    <PreviewUpdateContext.Provider value={updating}>
      {children}
    </PreviewUpdateContext.Provider>
  );
}

export function PreviewRegion({ id, className = "", children }) {
  const updating = useContext(PreviewUpdateContext);
  const active = updating instanceof Set && updating.has(id);

  return (
    <div
      data-preview-region={id}
      aria-busy={active || undefined}
      className={`relative ${className}`}
    >
      {children}
      {active ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-xl bg-background/80 backdrop-blur-sm">
          <Skeleton className="h-4 w-28" />
          <span className="text-xs font-medium text-muted-foreground">Updating…</span>
        </div>
      ) : null}
    </div>
  );
}
