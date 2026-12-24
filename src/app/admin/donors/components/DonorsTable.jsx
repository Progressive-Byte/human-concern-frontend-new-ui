"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight, ChevronUp, ChevronsUpDown } from "lucide-react";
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
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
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

function DonorMobileCard({
  item,
  returnQuery = "",
  onViewDetails,
  onEditProfile,
  onToggleStatus,
  onSendEmail,
}) {
  const isRegistered = String(item?.donorType || item?.type || "").toLowerCase() === "user";
  const name = item?.name || "—";
  const contact = item?.email || item?.phone || "";
  const recurring = Boolean(item?.isRecurring || Number(item?.activeSchedules || 0) > 0);
  const lastDonation = item?.lastDonationAt;
  const activeSchedules = Number(item?.activeSchedules || 0);

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar className="size-9 shrink-0">
            <AvatarFallback className="text-xs font-semibold text-foreground">
              {initialsFrom(name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            {item?.key ? (
              <Link
                href={`/admin/donors/${encodeURIComponent(item.key)}${returnQuery}`}
                className="inline-flex items-start gap-1 break-words font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-2"
              >
                <span>{name}</span>
                <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            ) : (
              <div className="break-words font-medium text-foreground">{name}</div>
            )}
            {contact ? (
              <div className="mt-0.5 break-words text-xs text-muted-foreground">{contact}</div>
            ) : null}
          </div>
        </div>
        <DonorRowActions
          donor={item}
          onViewDetails={onViewDetails}
          onEditProfile={onEditProfile}
          onToggleStatus={onToggleStatus}
          onSendEmail={onSendEmail}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={isRegistered ? "outline" : "secondary"}>
          {isRegistered ? "Registered" : "Guest"}
        </Badge>
        {isRegistered ? <DonorStatusPill status={item?.status} /> : null}
        {recurring ? <StatusBadge tone="success">Recurring</StatusBadge> : null}
      </div>

      <div className="flex items-start justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2.5">
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Total donated</div>
          <div className="mt-0.5 break-words text-base font-semibold tabular-nums text-foreground">
            {formatCurrency(Number(item?.totalDonated || 0))}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs text-muted-foreground">Donations</div>
          <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
            {item?.donationCount ?? "—"}
          </div>
        </div>
      </div>

      {lastDonation || activeSchedules > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {lastDonation ? (
            <span>Last donation: <span className="text-foreground">{formatDate(lastDonation)}</span></span>
          ) : null}
          {activeSchedules > 0 ? (
            <span>Recurring plans: <span className="text-foreground">{activeSchedules}</span></span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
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

  const emptyAction = hasActiveFilters ? (
    <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
      Clear filters
    </Button>
  ) : null;

  return (
    <div className="space-y-4">
      <div className="space-y-3 sm:hidden">
        {loading ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="space-y-3 p-4">
                <Skeleton className="h-5 w-2/3 rounded-md" />
                <Skeleton className="h-4 w-1/2 rounded-md" />
                <Skeleton className="h-14 w-full rounded-md" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <Empty className="border border-dashed bg-card px-5 py-10">
            <EmptyHeader>
              <EmptyTitle>No donors found</EmptyTitle>
              <EmptyDescription>
                {hasActiveFilters ? "No donors match these filters." : "No donors yet."}
              </EmptyDescription>
            </EmptyHeader>
            {emptyAction}
          </Empty>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {rows.map((item) => (
              <DonorMobileCard
                key={item?.key || item?.email || item?.name}
                item={item}
                returnQuery={returnQuery}
                onViewDetails={onViewDetails}
                onEditProfile={onEditProfile}
                onToggleStatus={onToggleStatus}
                onSendEmail={onSendEmail}
              />
            ))}
          </div>
        )}
      </div>

      <div className="hidden sm:block">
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
                action={emptyAction}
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
      </div>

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
