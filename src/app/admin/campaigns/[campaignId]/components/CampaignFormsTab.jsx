"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Plus } from "lucide-react";
import { getAdminForms } from "@/services/admin";
import FormsFilters from "@/app/admin/forms/components/FormsFilters";
import FormsTable from "@/app/admin/forms/components/FormsTable";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

function parseItems(res) {
  return res?.data?.items || res?.data?.data?.items || res?.items || [];
}

function parsePagination(res) {
  return res?.meta?.pagination || res?.meta?.data?.pagination || res?.pagination || null;
}

const CampaignFormsTab = ({ campaignId }) => {
  const router = useRouter();

  const [filters, setFilters] = useState({
    page: "1",
    limit: "10",
    sort: "createdAt",
    order: "desc",
    q: "",
    status: "",
    formKind: "",
  });

  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!campaignId) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminForms({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
          formKind: filters.formKind,
          campaignId,
        });
        if (!alive) return;
        setItems(parseItems(res));
        setPagination(parsePagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load forms.");
        setItems([]);
        setPagination(null);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [
    campaignId,
    filters.page,
    filters.limit,
    filters.sort,
    filters.order,
    filters.status,
    filters.formKind,
    debouncedQ,
    refreshKey,
  ]);

  function setPage(next) {
    setFilters((prev) => ({ ...prev, page: String(next) }));
  }

  function openCreate(kind) {
    if (!campaignId) return;
    const id = encodeURIComponent(campaignId);
    if (kind === "simple") {
      router.push(`/admin/forms/simple/new?campaignId=${id}`);
      return;
    }
    router.push(`/admin/forms/new?step=basics&campaignId=${id}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <FormsFilters
            q={filters.q}
            status={filters.status}
            formKind={filters.formKind}
            sort={filters.sort}
            order={filters.order}
            campaigns={[]}
            showCampaignFilter={false}
            showColumnPicker={false}
            onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
            onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
            onChangeFormKind={(next) => setFilters((prev) => ({ ...prev, page: "1", formKind: next }))}
            onChangeSort={(next) => setFilters((prev) => ({ ...prev, page: "1", sort: next }))}
            onChangeOrder={(next) => setFilters((prev) => ({ ...prev, page: "1", order: next }))}
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={!campaignId}
            className={buttonVariants({ className: "gap-2" })}
          >
            <Plus />
            New form
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => openCreate("complex")}>Complex form</DropdownMenuItem>
            <DropdownMenuItem onClick={() => openCreate("simple")}>Simple form</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <TableColumnPicker
          tableKey="forms"
          columns={getTableColumns("forms")}
          className="ml-auto"
        />
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <FormsTable
        items={items}
        loading={loading}
        pagination={pagination}
        campaignIdFilter={campaignId}
        onRefresh={() => setRefreshKey((key) => key + 1)}
        onPrevPage={() => setPage(Math.max(1, Number(pagination?.page || 1) - 1))}
        onNextPage={() => setPage(Number(pagination?.page || 1) + 1)}
      />
    </div>
  );
};

export default CampaignFormsTab;
