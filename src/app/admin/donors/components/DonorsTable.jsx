import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import StatusBadge from "@/app/admin/components/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

function RecurringPill({ value, loading }) {
  if (loading) return <span className="text-muted-foreground">—</span>;
  return value ? <StatusBadge tone="success">Yes</StatusBadge> : <span className="text-muted-foreground">—</span>;
}

const TABLE_COLUMNS = [
  { key: "donor", label: "Donor", index: 1, fixed: true },
  { key: "status", label: "Status", index: 2 },
  { key: "totalDonated", label: "Total Donated", index: 3 },
  { key: "donations", label: "Donations", index: 4 },
  { key: "lastDonation", label: "Last Donation", index: 5 },
  { key: "recurring", label: "Recurring", index: 6 },
  { key: "actions", label: "Actions", index: 7, fixed: true }
];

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

  return (
    <div className="space-y-4">
      <TableColumnPicker tableKey="donors" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("donors")} min-w-[1120px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Donor</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
            <TableHead className={tableHeadClass}>Total Donated</TableHead>
            <TableHead className={tableHeadClass}>Donations</TableHead>
            <TableHead className={tableHeadClass}>Last Donation</TableHead>
            <TableHead className={tableHeadClass}>Recurring</TableHead>
            <AdminTableActionHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={7} height="h-14" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow
              colSpan={7}
              title="No donors found"
              description="No donors match these filters."
            />
          ) : (
            rows.map((item) => (
              <TableRow key={item?.key || item?.email || item?.name} className="group hover:bg-muted/50">
                <TableCell className="h-14 px-4 py-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-9">
                      <AvatarFallback className="text-xs font-semibold text-foreground">
                        {initialsFrom(item?.name || item?.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground" title={item?.name || ""}>
                        {item?.name || "—"}
                      </div>
                      <div className="truncate text-xs text-muted-foreground" title={item?.email || item?.phone || ""}>
                        {item?.email || item?.phone || "—"}
                      </div>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <DonorStatusPill status={item?.status} />
                </TableCell>

                <TableCell className="h-14 px-4 py-0 text-foreground">
                  {formatCurrency(Number(item?.totalDonated || 0))}
                </TableCell>

                <TableCell className="h-14 px-4 py-0 text-foreground">{item?.donationCount ?? "—"}</TableCell>

                <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatDate(item?.lastDonationAt)}</TableCell>

                <TableCell className="h-14 px-4 py-0">
                  <RecurringPill
                    value={Boolean(recurringByKey?.[item?.key]?.isRecurring)}
                    loading={Boolean(recurringByKey?.[item?.key]?.loading)}
                  />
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
            ))
          )}
        </TableBody>
      </Table>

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
    </div>
  );
};

export default DonorsTable;
