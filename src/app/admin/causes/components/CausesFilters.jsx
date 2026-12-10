import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

const CausesFilters = ({ q, status, onChangeQ, onChangeStatus }) => {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search causes..."
          className="pl-9"
        />
      </div>

      <NativeSelect
        value={status}
        onChange={(e) => onChangeStatus?.(e.target.value)}
        className="w-full md:w-[180px]"
      >
        <NativeSelectOption value="">All Status</NativeSelectOption>
        <NativeSelectOption value="active">Active</NativeSelectOption>
        <NativeSelectOption value="archived">Archived</NativeSelectOption>
      </NativeSelect>
    </div>
  );
}


export default CausesFilters;
