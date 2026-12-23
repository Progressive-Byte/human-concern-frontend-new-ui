import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const CampaignsPagination = ({ pagination, onPrev, onNext }) => {
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 10);
  const total = Number(pagination?.total || 0);
  const pages = Number(pagination?.pages || Math.max(1, Math.ceil(total / limit)));
  const hasPrev = typeof pagination?.hasPrev === "boolean" ? pagination.hasPrev : page > 1;
  const hasNext = typeof pagination?.hasNext === "boolean" ? pagination.hasNext : page < pages;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {start} - {end} of {total}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>

          <span className="grid size-7 place-items-center rounded border border-border text-xs font-medium text-foreground">
            {page}
          </span>

          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <span className="text-sm text-muted-foreground">Page size: {limit}</span>
    </div>
  );
};

export default CampaignsPagination;
