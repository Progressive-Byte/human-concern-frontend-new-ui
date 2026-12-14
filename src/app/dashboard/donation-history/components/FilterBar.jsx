import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function FilterBar({ search, onSearchChange, cause, onCauseChange, causeOptions }) {
  const items = (Array.isArray(causeOptions) ? causeOptions : []).map((option) => ({
    value: String(option.value),
    label: String(option.label),
  }));

  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search campaigns..."
          className="pl-9"
        />
      </div>

      <Select items={items} value={cause} onValueChange={onCauseChange}>
        <SelectTrigger className="w-full sm:w-[190px]">
          <SelectValue placeholder="All Types" />
        </SelectTrigger>
        <SelectContent align="start" sideOffset={0}>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
