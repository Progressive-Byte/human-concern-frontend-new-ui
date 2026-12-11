import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const AdminTablePagination = ({
  page = 1,
  totalPages = 1,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  disabled = false,
  summary = null,
  className = "",
}) => {
  const currentPage = Number(page || 1);
  const pages = Math.max(1, Number(totalPages || 1));
  const canGoPrev = typeof hasPrev === "boolean" ? hasPrev : currentPage > 1;
  const canGoNext = typeof hasNext === "boolean" ? hasNext : currentPage < pages;

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <div className="flex items-center gap-2">
        <div className="text-sm text-muted-foreground">
          {summary || (
            <>
              Page <span className="font-medium text-foreground">{currentPage}</span> of{" "}
              <span className="font-medium text-foreground">{pages}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onPrev}
            disabled={disabled || !canGoPrev}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>

          <span className="grid size-7 place-items-center rounded border border-border text-xs font-medium text-foreground">
            {currentPage}
          </span>

          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onNext}
            disabled={disabled || !canGoNext}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AdminTablePagination;
