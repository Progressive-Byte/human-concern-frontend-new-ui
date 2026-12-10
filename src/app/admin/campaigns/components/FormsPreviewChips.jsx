import { Badge } from "@/components/ui/badge";

const FormsPreviewChips = ({ items = [] }) => {
  const rows = Array.isArray(items) ? items : [];
  if (rows.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {rows.slice(0, 3).map((f) => (
        <Badge key={f?.formId || f?.name} variant="secondary">
          {f?.name || "—"}
        </Badge>
      ))}
    </div>
  );
};

export default FormsPreviewChips;
