import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import AdminSelect from "@/app/admin/components/AdminSelect";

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

      <AdminSelect
        value={status}
        onChange={(next) => onChangeStatus?.(next)}
        options={[
          { value: "", label: "All Status" },
          { value: "active", label: "Active" },
          { value: "archived", label: "Archived" },
        ]}
        className="w-full md:w-[180px]"
      />
    </div>
  );
}


export default CausesFilters;
