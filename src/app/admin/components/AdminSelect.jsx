"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL_VALUE = "__all__";

function toSelectValue(value) {
  return value === "" || value === null || value === undefined ? ALL_VALUE : String(value);
}

function fromSelectValue(value) {
  return value === ALL_VALUE ? "" : value;
}

const AdminSelect = ({ value, onChange, options = [], placeholder = "Select", className, id, disabled = false, ariaLabel }) => {
  const items = options.map((option) => ({
    value: toSelectValue(option.value),
    label: option.label,
  }));

  return (
    <Select
      items={items}
      value={toSelectValue(value)}
      onValueChange={(next) => onChange?.(fromSelectValue(next))}
      disabled={disabled}
    >
      <SelectTrigger id={id} className={className} disabled={disabled} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent align="start" sideOffset={0}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default AdminSelect;
