"use client";

import Link from "next/link";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import DonorRowActions from "./DonorRowActions";
import DonorStatusPill from "./DonorStatusPill";
import { formatCurrency } from "@/utils/helpers";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch (e) {
    return "—";
  }
}

function initialsFrom(value) {
  const s = String(value || "").trim();
  if (!s) return "—";
  const parts = s.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] || "" : "";
  const out = `${first}${last}`.toUpperCase();
  return out || "—";
}

function SortableHead({ label, field, align = "left", sort, order, onSort }) {
  const active = sort === field;
  const Icon = active ? (order === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;
  const ariaSort = active ? (order === "asc" ? "ascending" : "descending") : "none";

  return (
    <TableHead
      aria-sort={ariaSort}
      className={align === "right" ? "h-11 px-0 text-right" : "h-11 px-0"}
    >
      <button
        type="button"
        onClick={() => onSort?.(field)}
        className={`flex h-11 w-full items-center gap-1 px-4 text-xs font-semibold text-foreground transition-colors hover:text-foreground/80 ${
          align === "right" ? "justify-end" : "justify-start"
        }`}
      >
        <span>{label}</span>
        <Icon className={`size-3.5 ${active ? "text-foreground" : "text-muted-foreground"}`} />
      </button>
    </TableHead>
  );
}

function RecurringPill({ value }) {
  if (value) return <StatusBadge tone="success">Yes</StatusBadge>;
  return <span className="text-muted-foreground">No</span>;
}

const DonorsTable = ({
  items,
  loading,
  pagination,
  returnQuery = "",
  sort = "createdAt",
  order = "desc",
  hasActiveFilters = false,
  onSort,
  onClearFilters,
  onPrevPage,
  onNextPage,
  onPageChange,
  onPageSizeChange,
  onViewDetails,
  onEditProfile,
  onToggleStatus,
  onSendEmail,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);

  return (
    <div className="space-y-4">
      <TooltipProvider delay={100}>
        <Table className={`${tableColumnClass("donors")} min-w-[1120px]`}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={tableHeadClass}>Donor</TableHead>
              <TableHead className={tableHeadClass}>Type</TableHead>
              <TableHead className={tableHeadClass}>Status</TableHead>
              <SortableHead
                label="Total Donated (USD)"
                field="totalDonated"
                align="right"
                sort={sort}
                order={order}
                onSort={onSort}
              />
              <TableHead className={tableHeadRightClass}>Donations</TableHead>
              <SortableHead
                label="Last Donation"
                field="lastDonationAt"
                sort={sort}
                order={order}
                onSort={onSort}
              />
              <TableHead className={tableHeadClass}>Recurring</TableHead>
              <AdminTableActionHead />
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <AdminTableSkeletonRows colSpan={8} height="h-14" />
            ) : rows.length === 0 ? (
              <AdminTableEmptyRow
                colSpan={8}
                title="No donors found"
                description={
                  hasActiveFilters
                    ? "No donors match these filters."
                    : "No donors yet."
                }
                action={
                  hasActiveFilters ? (
                    <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            ) : (
              rows.map((item) => {
                const isRegistered = String(item?.donorType || item?.type || "").toLowerCase() === "user";
                return (
                  <TableRow key={item?.key || item?.email || item?.name} className="group hover:bg-muted/50">
                    <TableCell className="h-14 px-4 py-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar className="size-9">
                          <AvatarFallback className="text-xs font-semibold text-foreground">
                            {initialsFrom(item?.name || item?.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          {item?.key ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Link
                                    href={`/admin/donors/${encodeURIComponent(item.key)}${returnQuery}`}
                                    className="block truncate font-medium text-foreground group-hover:underline"
                                  >
                                    {item?.name || "—"}
                                  </Link>
                                }
                              />
                              <TooltipContent>{item?.name || "—"}</TooltipContent>
                            </Tooltip>
                          ) : (
                            <div className="truncate font-medium text-foreground">
                              {item?.name || "—"}
                            </div>
                          )}
                          <div className="truncate text-xs text-muted-foreground">
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <span className="block truncate">
                                    {item?.email || item?.phone || "—"}
                                  </span>
                                }
                              />
                              <TooltipContent>{item?.email || item?.phone || "—"}</TooltipContent>
                            </Tooltip>
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="h-14 px-4 py-0">
                      <Badge variant={isRegistered ? "outline" : "secondary"}>
                        {isRegistered ? "Registered" : "Guest"}
                      </Badge>
                    </TableCell>

                    <TableCell className="h-14 px-4 py-0">
                      {isRegistered ? (
                        <DonorStatusPill status={item?.status} />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    <TableCell className="h-14 px-4 py-0 text-right tabular-nums text-foreground">
                      {formatCurrency(Number(item?.totalDonated || 0))}
                    </TableCell>

                    <TableCell className="h-14 px-4 py-0 text-right tabular-nums text-foreground">
                      {item?.donationCount ?? "—"}
                    </TableCell>

                    <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatDate(item?.lastDonationAt)}</TableCell>

                    <TableCell className="h-14 px-4 py-0">
                      <RecurringPill value={Boolean(item?.isRecurring || Number(item?.activeSchedules || 0) > 0)} />
                    </TableCell>

                    <AdminTableActionCell height="h-14">
                      <DonorRowActions
                        donor={item}
                        onViewDetails={onViewDetails}
                        onEditProfile={onEditProfile}
                        onToggleStatus={onToggleStatus}
                        onSendEmail={onSendEmail}
                      />
                    </AdminTableActionCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TooltipProvider>

      {pagination && total > 0 ? (
        <AdminTablePagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPrev={onPrevPage}
          onNext={onNextPage}
          onPageChange={onPageChange}
          disabled={loading}
          summary={
            <PaginationSummary
              page={pagination.page}
              limit={Number(pagination.limit || 20)}
              total={total}
              label="donors"
            />
          }
          pageSize={Number(pagination.limit || 20)}
          onPageSizeChange={onPageSizeChange}
        />
      ) : null}
    </div>
  );
};

export default DonorsTable;
