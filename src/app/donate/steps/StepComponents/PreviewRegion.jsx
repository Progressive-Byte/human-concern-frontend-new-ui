"use client";

import { createContext, useContext } from "react";
import { Pencil } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const PreviewUpdateContext = createContext(new Set());
const PreviewEditContext = createContext(null);

export function PreviewUpdateProvider({ updating, children }) {
  return (
    <PreviewUpdateContext.Provider value={updating}>
      {children}
    </PreviewUpdateContext.Provider>
  );
}

export function PreviewEditProvider({ onEdit, editableIds, children }) {
  const value = onEdit ? { onEdit, editableIds: editableIds || null } : null;
  return (
    <PreviewEditContext.Provider value={value}>
      {children}
    </PreviewEditContext.Provider>
  );
}

export function PreviewRegion({ id, className = "", children }) {
  const updating = useContext(PreviewUpdateContext);
  const edit = useContext(PreviewEditContext);
  const active = updating instanceof Set && updating.has(id);
  const canEdit = Boolean(edit) && (!edit.editableIds || edit.editableIds.has(id));

  return (
    <div
      data-preview-region={id}
      aria-busy={active || undefined}
      className={`group relative ${className}`}
    >
      {children}
      {canEdit ? (
        <span className="absolute left-0 top-2 z-30 h-6 w-8 -translate-x-full opacity-40 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            title="Edit this section"
            aria-label="Edit this section"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              edit.onEdit(id);
            }}
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Pencil className="size-3.5" />
          </button>
        </span>
      ) : null}
      {active ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-xl bg-background/80 backdrop-blur-sm">
          <Skeleton className="h-4 w-28" />
          <span className="text-xs font-medium text-muted-foreground">Updating…</span>
        </div>
      ) : null}
    </div>
  );
}
