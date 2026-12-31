"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getAdminCampaigns, getAdminForms } from "@/services/admin";
import FormsHeader from "./components/FormsHeader";
import FormsFilters from "./components/FormsFilters";
import FormsTable from "./components/FormsTable";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import CampaignPickerModal from "./components/CampaignPickerModal";
import ComplexFormQuickStartModal from "./components/ComplexFormQuickStartModal";
import SimpleFormQuickStartModal from "./components/SimpleFormQuickStartModal";
import CampaignUpsertModal from "@/app/admin/campaigns/components/CampaignUpsertModal";
import { Alert, AlertDescription } from "@/components/ui/alert";

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}

function parseItems(res) {
  return res?.data?.items || res?.data?.data?.items || res?.items || [];
}

function parsePagination(res) {
  return res?.meta?.pagination || res?.meta?.data?.pagination || res?.pagination || null;
}

const FormsPageClient = () => {
  const toast = useToast();
  const searchParams = useSearchParams();

  const initialCampaignId = searchParams.get("campaignId") || "";

  const [filters, setFilters] = useState({
    page: "1",
    limit: "10",
    sort: "createdAt",
    order: "desc",
    q: "",
    status: "",
    campaignId: initialCampaignId,
    formKind: "",
    designationId: "",
    causeId: "",
    zakat: "",
  });

  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [campaigns, setCampaigns] = useState([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [quickStartCampaignId, setQuickStartCampaignId] = useState("");
  const [simpleQuickStartCampaignId, setSimpleQuickStartCampaignId] = useState("");
  const [campaignCreateOpen, setCampaignCreateOpen] = useState(false);
  const [pickerPreselectId, setPickerPreselectId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setCampaignsLoading(true);
    (async () => {
      try {
        const res = await getAdminCampaigns({ page: "1", limit: "50", order: "desc" });
        if (!alive) return;
        setCampaigns(res?.data?.items || []);
      } catch {
        if (!alive) return;
        setCampaigns([]);
      } finally {
        if (!alive) return;
        setCampaignsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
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
          campaignId: filters.campaignId,
          formKind: filters.formKind,
          designationId: filters.designationId,
          causeId: filters.causeId,
          zakat: filters.zakat,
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
        if (!alive) return;
        setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [filters.page, filters.limit, filters.sort, filters.order, filters.status, filters.campaignId, filters.formKind, filters.designationId, filters.causeId, filters.zakat, debouncedQ, refreshKey]);


  const campaignLabel = useMemo(() => {
    if (!filters.campaignId) return "";
    const c = campaigns.find((x) => String(x?.id || x?._id) === String(filters.campaignId));
    return c?.name || c?.slug || "";
  }, [campaigns, filters.campaignId]);

  function setPage(next) {
    setFilters((prev) => ({ ...prev, page: String(next) }));
  }

  const hasActiveFilters = Boolean(
    filters.q ||
    filters.status ||
    filters.campaignId ||
    filters.formKind ||
    filters.designationId ||
    filters.causeId ||
    filters.zakat
  );

  function clearFilters() {
    setFilters((prev) => ({
      ...prev,
      page: "1",
      q: "",
      status: "",
      campaignId: "",
      formKind: "",
      designationId: "",
      causeId: "",
      zakat: "",
    }));
  }

  function openCreate() {
    setPickerOpen(true);
  }

  function normalizeCreatedCampaign(payload) {
    const d = payload?.data?.data || payload?.data?.item || payload?.data?.campaign || payload?.data || payload || {};
    const id = String(d?.id || d?._id || "");
    if (!id) return null;
    return {
      id,
      name: String(d?.name || ""),
      slug: String(d?.slug || ""),
      status: String(d?.status || "draft"),
    };
  }

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <FormsHeader onCreate={openCreate} />

      <CampaignPickerModal
        open={pickerOpen}
        campaigns={campaigns}
        loading={campaignsLoading}
        preselectedId={pickerPreselectId}
        onClose={() => {
          setPickerOpen(false);
          setPickerPreselectId("");
        }}
        onCreateCampaign={() => setCampaignCreateOpen(true)}
        onSelect={(id, kind) => {
          setPickerOpen(false);
          setPickerPreselectId("");
          if (!id) {
            toast.error("Select a campaign");
            return;
          }
          if (kind === "simple") {
            setSimpleQuickStartCampaignId(String(id));
            return;
          }
          setQuickStartCampaignId(String(id));
        }}
      />

      <ComplexFormQuickStartModal
        open={Boolean(quickStartCampaignId)}
        campaignId={quickStartCampaignId}
        onClose={() => setQuickStartCampaignId("")}
      />

      <SimpleFormQuickStartModal
        open={Boolean(simpleQuickStartCampaignId)}
        campaignId={simpleQuickStartCampaignId}
        onClose={() => setSimpleQuickStartCampaignId("")}
      />

      <CampaignUpsertModal
        open={campaignCreateOpen}
        mode="create"
        campaignId=""
        onClose={() => setCampaignCreateOpen(false)}
        onSuccess={(res) => {
          const created = normalizeCreatedCampaign(res);
          if (!created?.id) return;
          setCampaigns((prev) => {
            const rows = Array.isArray(prev) ? prev : [];
            const next = [created, ...rows.filter((c) => String(c?.id || c?._id) !== String(created.id))];
            return next;
          });
          setPickerPreselectId(created.id);
        }}
      />

      {filters.campaignId && campaignLabel ? (
        <Alert>
          <AlertDescription>
            Filtering by campaign: <span className="font-semibold">{campaignLabel}</span>
          </AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <FormsFilters
        q={filters.q}
        status={filters.status}
        formKind={filters.formKind}
        designationId={filters.designationId}
        causeId={filters.causeId}
        zakat={filters.zakat}
        onChangeContentFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: "1" }))}
        campaignId={filters.campaignId}
        sort={filters.sort}
        order={filters.order}
        campaigns={campaignsLoading ? [] : campaigns}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        onChangeStatus={(next) =>
          setFilters((prev) => ({
            ...prev,
            page: "1",
            status: next,
            campaignId: String(next || "").trim() ? "" : prev.campaignId,
          }))
        }
        onChangeCampaignId={(next) =>
          setFilters((prev) => ({
            ...prev,
            page: "1",
            campaignId: next,
            status: String(next || "").trim() ? "" : prev.status,
          }))
        }
        onChangeFormKind={(next) => setFilters((prev) => ({ ...prev, page: "1", formKind: next }))}
        onChangeSort={(next) => setFilters((prev) => ({ ...prev, page: "1", sort: next }))}
        onChangeOrder={(next) => setFilters((prev) => ({ ...prev, page: "1", order: next }))}
      />

      <FormsTable
        items={items}
        loading={loading}
        pagination={pagination}
        campaignIdFilter={filters.campaignId}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onRefresh={() => setRefreshKey((k) => k + 1)}
        onPrevPage={() => setPage(Math.max(1, Number(pagination?.page || 1) - 1))}
        onNextPage={() => setPage(Number(pagination?.page || 1) + 1)}
        onPageChange={setPage}
        onPageSizeChange={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: String(next) }))}
      />
    </main>
  );
}
export default FormsPageClient;
