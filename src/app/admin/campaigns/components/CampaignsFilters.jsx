"use client";

import { useEffect, useState } from "react";
import { ListFilter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "ended", label: "Ended" },
  { value: "archived", label: "Archived" },
];

const CampaignsFilters = ({ q, status, onChangeQ, onChangeStatus }) => {
  const [open, setOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState(status || "");

  useEffect(() => {
    setDraftStatus(status || "");
  }, [status]);

  const selectedStatus = STATUS_OPTIONS.find((option) => option.value === status);
  const hasStatus = Boolean(status);

  function handleOpenChange(next) {
    setOpen(next);
    setDraftStatus(status || "");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(event) => onChangeQ(event.target.value)}
          placeholder="Search campaigns..."
          aria-label="Search campaigns"
          className="h-10 pl-9"
        />
      </div>

      <div
        className={`inline-flex h-8 items-center rounded-md border-[1.5px] transition-colors ${
          hasStatus ? "border-solid border-foreground/30 bg-muted/50" : "border-dashed border-border"
        }`}
      >
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger
            className={`inline-flex h-full items-center gap-2 bg-transparent text-xs font-semibold text-foreground transition-colors hover:bg-muted/60 ${
              hasStatus ? "rounded-l-md pl-2 pr-1" : "rounded-md px-3"
            }`}
          >
            <ListFilter className="size-3.5" />
            <span>{selectedStatus ? `Status ${selectedStatus.label}` : "Status"}</span>
          </PopoverTrigger>

          <PopoverContent align="start" className="w-[220px] p-2">
            <div className="flex flex-col">
              {STATUS_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors hover:bg-muted/60"
                >
                  <Checkbox
                    aria-label={option.label}
                    checked={draftStatus === option.value}
                    onCheckedChange={(checked) =>
                      setDraftStatus(checked ? option.value : "")
                    }
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>

            <Button
              type="button"
              size="sm"
              className="mt-1 w-full"
              disabled={draftStatus === (status || "")}
              onClick={() => {
                onChangeStatus(draftStatus);
                setOpen(false);
              }}
            >
              Apply
            </Button>
          </PopoverContent>
        </Popover>

        {hasStatus ? (
          <button
            type="button"
            aria-label="Clear status filter"
            onClick={() => {
              setDraftStatus("");
              setOpen(false);
              onChangeStatus("");
            }}
            className="mr-1 grid size-5 place-items-center rounded bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
};

export default CampaignsFilters;
