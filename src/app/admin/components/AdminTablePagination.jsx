import { ChevronLeft, ChevronRight } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";

export function PaginationSummary({ page = 1, limit = 10, total = 0, label = "items" }) {
  const safeTotal = Math.max(0, Number(total || 0));
  const safeLimit = Math.max(1, Number(limit || 10));
  const safePage = Math.max(1, Number(page || 1));
  const start = safeTotal === 0 ? 0 : Math.min((safePage - 1) * safeLimit + 1, safeTotal);
  const end = Math.min(safePage * safeLimit, safeTotal);

  return (
    <>
      Showing <span className="font-medium text-foreground">{start}–{end}</span> of{" "}
      <span className="font-medium text-foreground">{safeTotal}</span> {label}
    </>
  );
}

function getPageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pageSet = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  if (currentPage <= 3) {
    pageSet.add(2);
    pageSet.add(3);
    pageSet.add(4);
  }
  if (currentPage >= totalPages - 2) {
    pageSet.add(totalPages - 3);
    pageSet.add(totalPages - 2);
    pageSet.add(totalPages - 1);
  }

  const sortedPages = [...pageSet].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items = [];
  let previous = 0;

  for (const pageNumber of sortedPages) {
    if (pageNumber - previous > 1) items.push(`ellipsis-${previous}`);
    items.push(pageNumber);
    previous = pageNumber;
  }

  return items;
}

const AdminTablePagination = ({
  page = 1,
  totalPages = 1,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onPageChange,
  disabled = false,
  summary = null,
  pageSize = null,
  onPageSizeChange = null,
  pageSizeOptions = [10, 15, 20, 50],
  className = "",
}) => {
  const currentPage = Number(page || 1);
  const pages = Math.max(1, Number(totalPages || 1));
  const canGoPrev = typeof hasPrev === "boolean" ? hasPrev : currentPage > 1;
  const canGoNext = typeof hasNext === "boolean" ? hasNext : currentPage < pages;
  const showControls = pages > 1;
  const pageItems = showControls ? getPageItems(currentPage, pages) : [];

  function goToPage(nextPage) {
    if (disabled || !onPageChange || nextPage === currentPage) return;
    if (nextPage < 1 || nextPage > pages) return;
    onPageChange(nextPage);
  }

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <div aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground">
        {summary || (
          <>
            Page <span className="font-medium text-foreground">{currentPage}</span> of{" "}
            <span className="font-medium text-foreground">{pages}</span>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {pageSize && onPageSizeChange ? (
          <AdminSelect
            value={String(pageSize)}
            onChange={(next) => onPageSizeChange(Number(next || pageSize))}
            options={pageSizeOptions.map((size) => ({
              value: String(size),
              label: `${size} per page`,
            }))}
            ariaLabel="Rows per page"
            className="h-8 w-[130px]"
          />
        ) : null}

        {showControls ? (
          <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center justify-end gap-1 rounded-lg bg-muted/40 p-1"
          >
          <Button
            variant="ghost"
            size="icon"
            className="size-8 max-lg:size-11"
            onClick={onPrev}
            disabled={disabled || !canGoPrev}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>

          <span className="px-1 text-xs font-medium text-muted-foreground sm:hidden">
            Page {currentPage} of {pages}
          </span>

          {pageItems.map((item) => {
            if (typeof item === "string") {
              return (
                <span
                  key={item}
                  className="hidden size-8 max-lg:size-11 place-items-center text-sm text-muted-foreground sm:grid"
                  aria-hidden="true"
                >
                  …
                </span>
              );
            }

            const isCurrent = item === currentPage;
            return (
              <Button
                key={item}
                variant={isCurrent ? "default" : "ghost"}
                size="icon"
                className={`hidden size-8 max-lg:size-11 px-0 text-sm font-medium sm:inline-flex ${
                  isCurrent ? "" : "text-muted-foreground"
                }`}
                onClick={() => goToPage(item)}
                disabled={disabled || (!onPageChange && !isCurrent)}
                aria-label={`Page ${item}`}
                aria-current={isCurrent ? "page" : undefined}
              >
                {item}
              </Button>
            );
          })}

          <Button
            variant="ghost"
            size="icon"
            className="size-8 max-lg:size-11"
            onClick={onNext}
            disabled={disabled || !canGoNext}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
          </nav>
        ) : null}
      </div>
    </div>
  );
};

export default AdminTablePagination;
