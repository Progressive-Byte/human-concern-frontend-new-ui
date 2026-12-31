"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/** Lists the required builder sections that are still empty, each with a button to open it. */
const MissingSectionsNotice = ({ id, items = [], onFix }) => {
  if (!items.length) return null;

  return (
    <Alert id={id} className="scroll-my-20 border-amber-300 bg-amber-50">
      <AlertDescription className="space-y-2 text-amber-900">
        <div className="text-sm font-semibold">Finish these before you publish</div>
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.key} className="flex items-center justify-between gap-3">
              <span className="min-w-0 text-xs">
                <span className="font-semibold">{item.title}:</span> {item.message}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                aria-label={`Fix ${item.title}`}
                onClick={() => onFix?.(item)}
              >
                Fix
              </Button>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
};

export default MissingSectionsNotice;
