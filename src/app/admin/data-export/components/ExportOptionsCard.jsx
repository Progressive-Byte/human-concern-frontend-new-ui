"use client";

import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const FORMATS = [
  { value: "csv", label: "CSV", hint: "One section per table" },
  { value: "xlsx", label: "Excel (.xlsx)", hint: "One sheet per table" },
  { value: "pdf", label: "PDF", hint: "Landscape, first 12 columns" },
];

const ExportOptionsCard = ({
  format,
  setFormat,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  selectedTables = [],
  creating = false,
  onExport,
}) => {
  return (
    <Card className="hc-animate-fade-up h-max gap-0 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-foreground"><span className="hidden sm:inline">2. </span>Format</h2>

      <RadioGroup value={format} onValueChange={setFormat} className="mt-3 gap-2">
        {FORMATS.map((f) => (
          <div
            key={f.value}
            onClick={() => setFormat(f.value)}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
              format === f.value ? "border-primary" : "border-border"
            }`}
          >
            <RadioGroupItem value={f.value} id={`export-format-${f.value}`} className="mt-0.5" />
            <div className="min-w-0">
              <Label htmlFor={`export-format-${f.value}`} className="block cursor-pointer text-sm font-semibold">
                {f.label}
              </Label>
              <span className="block text-xs text-muted-foreground">{f.hint}</span>
            </div>
          </div>
        ))}
      </RadioGroup>

      <div className="mt-5 border-t pt-4">
        <h3 className="text-sm font-semibold text-foreground"><span className="hidden sm:inline">3. </span>Date range</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Optional. Filters every selected table by created date.
        </p>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="min-w-0 sm:flex-1">
            <AdminDatePicker
              ariaLabel="From date"
              value={dateFrom}
              onChange={setDateFrom}
              maxDate={dateTo}
              placeholder="Select date"
              className="h-11 sm:h-9"
            />
          </div>
          <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">to</span>
          <div className="min-w-0 sm:flex-1">
            <AdminDatePicker
              ariaLabel="To date"
              value={dateTo}
              onChange={setDateTo}
              minDate={dateFrom}
              placeholder="Select date"
              className="h-11 sm:h-9"
            />
          </div>
        </div>

        {dateFrom || dateTo ? (
          <Button
            variant="link"
            size="sm"
            className="mt-2 h-auto p-0"
            onClick={() => {
              setDateFrom("");
              setDateTo("");
            }}
          >
            Clear range
          </Button>
        ) : null}
      </div>

      <div className="mt-4 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
        {selectedTables.length
          ? `${selectedTables.length} table${selectedTables.length !== 1 ? "s" : ""} selected`
          : "No tables selected yet"}
        {dateFrom || dateTo ? ` · ${dateFrom || "start"} → ${dateTo || "today"}` : ""}
      </div>

      <Button onClick={onExport} disabled={creating || !selectedTables.length} className="mt-4 h-11 w-full sm:h-9">
        {creating ? "Queuing…" : "Export"}
      </Button>
    </Card>
  );
};

export default ExportOptionsCard;
