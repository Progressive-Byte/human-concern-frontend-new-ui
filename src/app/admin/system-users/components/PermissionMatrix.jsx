"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const GROUP_LABELS = {
  dashboard: "Dashboard",
  campaigns: "Campaigns",
  forms: "Forms",
  categories: "FC Categories",
  causes: "Causes",
  designations: "Designations",
  objectives: "Objectives",
  addons: "Add-ons",
  donors: "Donors",
  transactions: "Transactions",
  schedules: "Schedules",
  settings: "Settings",
  payment: "Payments",
  abandonment: "Abandonments",
  audit: "Audit Logs",
  data: "Data Export",
  users: "System Users",
  roles: "Roles & Permissions",
};

// Areas that exist in the permission catalog but have no screen yet.
const NOT_BUILT = new Set(["abandonment"]);

const VISIBLE_CHIPS = 6;

function groupLabel(prefix) {
  if (GROUP_LABELS[prefix]) return GROUP_LABELS[prefix];
  const s = String(prefix || "other");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Permission picker: search + one compact line per permission (friendly name, key in the tooltip),
 * a running "n of m selected" counter, per-group select all/none and removable chips of what's
 * already granted — so a long catalog stays scannable.
 */
const PermissionMatrix = ({ groups, value, onChange, disabled = false }) => {
  const selected = Array.isArray(value) ? value : [];
  const [query, setQuery] = useState("");
  const list = useMemo(() => (Array.isArray(groups) ? groups : []), [groups]);

  const totalCount = useMemo(
    () => list.reduce((sum, g) => sum + (g.permissions || []).length, 0),
    [list],
  );

  const labelByKey = useMemo(() => {
    const map = new Map();
    list.forEach((g) => {
      (g.permissions || []).forEach((p) => map.set(p.key, p.description || p.key));
    });
    return map;
  }, [list]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list
      .map((g) => ({
        prefix: g.prefix,
        permissions: (g.permissions || []).filter(
          (p) =>
            p.key.toLowerCase().includes(q) ||
            String(p.description || "").toLowerCase().includes(q) ||
            groupLabel(g.prefix).toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.permissions.length > 0);
  }, [list, query]);

  const matchedCount = useMemo(
    () => filtered.reduce((sum, g) => sum + (g.permissions || []).length, 0),
    [filtered],
  );

  function setKeys(next) {
    if (disabled) return;
    onChange?.(next);
  }

  function toggle(key) {
    setKeys(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
  }

  function setGroup(keys, selectAll) {
    if (selectAll) setKeys(Array.from(new Set([...selected, ...keys])));
    else setKeys(selected.filter((k) => !keys.includes(k)));
  }

  if (list.length === 0) {
    return <div className="text-sm text-muted-foreground">No permissions available.</div>;
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-muted/50 px-3 py-2.5">
        <Input
          value={query}
          disabled={disabled}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search permissions…"
          aria-label="Search permissions"
          className="w-full max-w-[220px]"
        />
        <span className="text-xs font-semibold text-foreground">
          {selected.length} of {totalCount} selected
        </span>
        {query.trim() ? (
          <span className="text-xs text-muted-foreground">
            {matchedCount} match{matchedCount === 1 ? "" : "es"}
          </span>
        ) : null}
        {!disabled && selected.length > 0 ? (
          <Button variant="link" size="sm" className="ml-auto h-auto p-0" onClick={() => setKeys([])}>
            Clear all
          </Button>
        ) : null}
      </div>

      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 border-b px-3 py-2">
          {selected.slice(0, VISIBLE_CHIPS).map((key) => (
            <Badge key={key} variant="secondary" className="max-w-[220px] gap-1 pr-1" title={key}>
              <span className="truncate">{labelByKey.get(key) || key}</span>
              {!disabled ? (
                <button
                  type="button"
                  onClick={() => toggle(key)}
                  aria-label={`Remove ${key}`}
                  className="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              ) : null}
            </Badge>
          ))}
          {selected.length > VISIBLE_CHIPS ? (
            <span className="text-xs text-muted-foreground">+{selected.length - VISIBLE_CHIPS} more</span>
          ) : null}
        </div>
      ) : null}

      <div className="max-h-[52vh] space-y-0.5 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <div className="px-3 py-8 text-center text-sm text-muted-foreground">
            No permissions match “{query.trim()}”.
          </div>
        ) : null}

        {filtered.map((group) => {
          const perms = group.permissions || [];
          const keys = perms.map((p) => p.key);
          const picked = keys.filter((k) => selected.includes(k)).length;
          const allSelected = keys.length > 0 && picked === keys.length;
          const notBuilt = NOT_BUILT.has(group.prefix);

          return (
            <div key={group.prefix} className="rounded-lg px-1 py-1">
              <div className="flex items-center justify-between gap-2 px-2 py-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {groupLabel(group.prefix)}
                  <span className="ml-1.5 font-normal normal-case tracking-normal text-muted-foreground/70">
                    {picked}/{keys.length}
                    {notBuilt ? " · not built yet" : ""}
                  </span>
                </span>
                {!disabled ? (
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0"
                    onClick={() => setGroup(keys, !allSelected)}
                  >
                    {allSelected ? "None" : "Select all"}
                  </Button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                {perms.map((perm) => {
                  const id = `perm-${perm.key}`;
                  return (
                    <div
                      key={perm.key}
                      title={perm.key}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
                        disabled ? "text-muted-foreground" : "hover:bg-muted/50"
                      }`}
                    >
                      <Checkbox
                        id={id}
                        disabled={disabled}
                        checked={selected.includes(perm.key)}
                        onCheckedChange={() => toggle(perm.key)}
                      />
                      <Label
                        htmlFor={id}
                        className={`min-w-0 truncate text-xs font-normal ${
                          disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer text-foreground"
                        }`}
                      >
                        {perm.description || perm.key}
                      </Label>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PermissionMatrix;
