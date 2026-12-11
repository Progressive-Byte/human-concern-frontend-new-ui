import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import StatusBadge from "@/app/admin/components/StatusBadge";
import DonorRowActions from "./DonorRowActions";
import DonorStatusPill from "./DonorStatusPill";
import { formatCurrency } from "@/utils/helpers";

function SkeletonRows() {
  return (
    <div className="space-y-3 px-5 py-4">
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
    </div>
  );
}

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

function RecurringPill({ value, loading }) {
  if (loading) return <span className="text-muted-foreground">—</span>;
  return value ? <StatusBadge tone="success">Yes</StatusBadge> : <span className="text-muted-foreground">—</span>;
}

const DonorsTable = ({
  items,
  loading,
  pagination,
  recurringByKey,
  onPrevPage,
  onNextPage,
  onViewDetails,
  onEditProfile,
  onToggleStatus,
  onSendEmail,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const totalCount = Number(pagination?.total || 0);
  const titleCount = totalCount > 0 ? totalCount : rows.length;

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Donors ({titleCount})</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No donors found. Try a different search or filter.</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[1120px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Donor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total Donated</TableHead>
                <TableHead>Donations</TableHead>
                <TableHead>Last Donation</TableHead>
                <TableHead>Recurring</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => (
                <TableRow key={item?.key || item?.email || item?.name}>
                  <TableCell className="px-5 py-4 align-top">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="size-10">
                        <AvatarFallback className="text-sm font-semibold text-foreground">
                          {initialsFrom(item?.name || item?.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground">{item?.name || "—"}</div>
                        <div className="mt-0.5 truncate text-sm text-muted-foreground">
                          {item?.email || item?.phone || "—"}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 align-top">
                    <DonorStatusPill status={item?.status} />
                  </TableCell>

                  <TableCell className="py-4 align-top text-foreground">
                    {formatCurrency(Number(item?.totalDonated || 0))}
                  </TableCell>

                  <TableCell className="py-4 align-top text-foreground">{item?.donationCount ?? "—"}</TableCell>

                  <TableCell className="py-4 align-top text-muted-foreground">{formatDate(item?.lastDonationAt)}</TableCell>

                  <TableCell className="py-4 align-top">
                    <RecurringPill
                      value={Boolean(recurringByKey?.[item?.key]?.isRecurring)}
                      loading={Boolean(recurringByKey?.[item?.key]?.loading)}
                    />
                  </TableCell>

                  <TableCell className="py-4 pr-5 align-top text-right">
                    <DonorRowActions
                      donor={item}
                      onViewDetails={onViewDetails}
                      onEditProfile={onEditProfile}
                      onToggleStatus={onToggleStatus}
                      onSendEmail={onSendEmail}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination ? (
        <AdminTablePagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPrev={onPrevPage}
          onNext={onNextPage}
          summary={
            <>
              Showing <span className="font-medium text-foreground">{Number(rows.length || 0)}</span> of{" "}
              <span className="font-medium text-foreground">{Number(pagination?.total || 0)}</span> donors
            </>
          }
        />
      ) : null}
    </Card>
  );
};
export default DonorsTable;
