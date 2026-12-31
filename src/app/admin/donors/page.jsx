"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import {
  getAdminCampaigns,
  getAdminForms,
  getAdminDonors,
  updateAdminDonorStatus,
} from "@/services/admin";
import DonorsHeader from "./components/DonorsHeader";
import DonorsFilters from "./components/DonorsFilters";
import DonorsTable from "./components/DonorsTable";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import SendDonorEmailModal from "./components/SendDonorEmailModal";
import EditDonorProfileModal from "./components/EditDonorProfileModal";

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timeout);
  }, [value, delayMs]);

  return debounced;
}

function normalizeItemsResponse(res) {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

function normalizePagination(res) {
  const p =
    res?.meta?.pagination ||
    res?.data?.meta?.pagination ||
    res?.pagination ||
    res?.data?.pagination ||
    res?.data?.data?.pagination ||
    null;
  if (!p) return null;

  const page = Number(p.page || 1);
  const limit = Number(p.limit || 20);
  const total = Number(p.total || 0);
  const totalPages = Number(
    p.pages || p.totalPages || Math.max(1, Math.ceil(total / Math.max(1, limit))),
  );

  return { page, limit, total, totalPages };
}

const DEFAULT_FILTERS = {
  page: "1",
  limit: "20",
  sort: "createdAt",
  order: "desc",
  q: "",
  status: "",
  type: "",
  campaignId: "",
  formId: "",
  recurring: "",
  minTotal: "",
  maxTotal: "",
  lastDonation: "",
};

const URL_FILTER_KEYS = Object.keys(DEFAULT_FILTERS);

// The amount box can hold a half-typed number such as "12.", which the API refuses.
function toAmountParam(value) {
  const amount = Number(value);
  return value !== "" && Number.isFinite(amount) && amount >= 0 ? String(amount) : "";
}

function normalizeDonor(raw) {
  const key = String(raw?.key || raw?.donorKey || raw?.id || raw?._id || "");
  const name = String(raw?.name || raw?.fullName || raw?.email || "");
  const email = raw?.email || "";
  const phone = raw?.phone || "";
  const donorType = String(raw?.donorType || raw?.type || "").toLowerCase();
  const status = String(raw?.status || "");
  const totalDonated = typeof raw?.totalDonated === "number" ? raw.totalDonated : Number(raw?.totalDonated || 0);
  const donationCount = Number(raw?.donationCount || 0);
  const lastDonationAt = raw?.lastDonationAt || raw?.updatedAt || null;
  const createdAt = raw?.createdAt || null;
  const activeSchedules = Number(raw?.activeSchedules || 0);
  const isRecurring = Boolean(raw?.isRecurring) || activeSchedules > 0;

  return {
    key, name, email, phone, donorType, type: donorType, status,
    totalDonated, donationCount, lastDonationAt, createdAt, isRecurring, activeSchedules,
  };
}

const AdminDonorsPage = () => {
  const toast = useToast();
  const router = useRouter();

  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);
  const debouncedQ = useDebouncedValue(filters.q, 300);
  const minTotal = useDebouncedValue(toAmountParam(filters.minTotal), 300);
  const maxTotal = useDebouncedValue(toAmountParam(filters.maxTotal), 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [campaignOptions, setCampaignOptions] = useState([]);
  const [formOptions, setFormOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);

  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);
  const [confirmStatusLoading, setConfirmStatusLoading] = useState(false);
  const [confirmDonor, setConfirmDonor] = useState(null);

  const [emailOpen, setEmailOpen] = useState(false);
  const [emailDonor, setEmailDonor] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileMode, setProfileMode] = useState("edit");
  const [profileDonor, setProfileDonor] = useState(null);

  function refresh() {
    setRefreshKey((prev) => prev + 1);
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const next = { ...DEFAULT_FILTERS };
    for (const key of URL_FILTER_KEYS) {
      if (!sp.has(key)) continue;
      const raw = sp.get(key);
      if (raw !== null) next[key] = raw;
    }
    setFilters(next);
    setUrlReady(true);
  }, []);

  useEffect(() => {
    if (!urlReady || typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    for (const key of URL_FILTER_KEYS) {
      const value = String(filters[key] ?? "");
      const defaultValue = String(DEFAULT_FILTERS[key] ?? "");
      if (!value || value === defaultValue) sp.delete(key);
      else sp.set(key, value);
    }
    const query = sp.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (next !== current) window.history.replaceState(null, "", next);
  }, [filters, urlReady]);

  useEffect(() => {
    let alive = true;
    setOptionsLoading(true);

    Promise.all([
      getAdminCampaigns({ page: "1", limit: "200", order: "desc", options: true }),
      getAdminForms({ page: "1", limit: "500", order: "desc", options: true }),
    ])
      .then(([campaignsRes, formsRes]) => {
        if (!alive) return;
        const campaignItems = campaignsRes?.data?.items || campaignsRes?.items || [];
        const formItems = formsRes?.data?.items || formsRes?.items || [];
        setCampaignOptions(
          (Array.isArray(campaignItems) ? campaignItems : [])
            .map((campaign) => ({
              value: String(campaign?.id || campaign?._id || ""),
              label: String(campaign?.name || campaign?.slug || "—"),
            }))
            .filter((option) => option.value)
        );
        setFormOptions(
          (Array.isArray(formItems) ? formItems : [])
            .map((form) => ({
              value: String(form?.id || form?._id || ""),
              label: String(form?.name || form?.title || "—"),
              campaignId: String(form?.campaignId || form?.campaign?._id || form?.campaign || ""),
            }))
            .filter((option) => option.value)
        );
      })
      .catch(() => {
        if (!alive) return;
        setCampaignOptions([]);
        setFormOptions([]);
      })
      .finally(() => {
        if (alive) setOptionsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!urlReady) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const res = await getAdminDonors({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
          type: filters.type,
          campaignId: filters.campaignId || undefined,
          formId: filters.formId || undefined,
          recurring: filters.recurring,
          minTotal,
          maxTotal,
          lastDonation: filters.lastDonation,
        });

        if (!alive) return;

        const rawItems = normalizeItemsResponse(res);
        const normalized = (Array.isArray(rawItems) ? rawItems : []).map(normalizeDonor);
        setItems(normalized);
        setPagination(normalizePagination(res));
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load donors.");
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
  }, [filters.page, filters.limit, filters.sort, filters.order, debouncedQ, filters.status, filters.type, filters.campaignId, filters.formId, filters.recurring, minTotal, maxTotal, filters.lastDonation, refreshKey, urlReady]);


  const returnQuery = useMemo(() => {
    const sp = new URLSearchParams();
    for (const key of URL_FILTER_KEYS) {
      const value = String(filters[key] ?? "");
      const defaultValue = String(DEFAULT_FILTERS[key] ?? "");
      if (!value || value === defaultValue) continue;
      sp.set(key, value);
    }
    const query = sp.toString();
    return query ? `?${query}` : "";
  }, [filters]);

  const hasActiveFilters = Boolean(
    filters.q ||
    filters.status ||
    filters.type ||
    filters.campaignId ||
    filters.formId ||
    filters.recurring ||
    filters.minTotal ||
    filters.maxTotal ||
    filters.lastDonation ||
    filters.sort !== DEFAULT_FILTERS.sort ||
    filters.order !== DEFAULT_FILTERS.order
  );

  function clearFilters() {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, limit: prev.limit }));
  }

  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);
  const visibleForms = filters.campaignId
    ? formOptions.filter((form) => form.campaignId === filters.campaignId)
    : formOptions;

  async function confirmToggleStatus() {
    const donor = confirmDonor;
    if (!donor?.key) return;
    if (String(donor?.donorType || donor?.type || "").toLowerCase() !== "user") {
      toast.info("Status change applies to registered users only.");
      setConfirmStatusOpen(false);
      setConfirmDonor(null);
      return;
    }

    const current = String(donor?.status || "").toLowerCase();
    const nextStatus = current === "active" ? "inactive" : "active";

    setConfirmStatusLoading(true);
    try {
      await updateAdminDonorStatus(donor.key, { status: nextStatus });
      toast.success(nextStatus === "active" ? "Donor activated" : "Donor suspended");
      refresh();
    } catch (e) {
      toast.error(e?.message || "Status update failed");
    } finally {
      setConfirmStatusLoading(false);
      setConfirmStatusOpen(false);
      setConfirmDonor(null);
    }
  }


  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <DonorsHeader
        onCreate={() => {
          setProfileMode("create");
          setProfileDonor(null);
          setProfileOpen(true);
        }}
      />

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <DonorsFilters
        q={filters.q}
        status={filters.status}
        type={filters.type}
        campaignId={filters.campaignId}
        formId={filters.formId}
        sort={filters.sort}
        order={filters.order}
        campaigns={campaignOptions}
        forms={visibleForms}
        campaignsLoading={optionsLoading}
        hasActiveFilters={hasActiveFilters}
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
        onChangeType={(next) => setFilters((prev) => ({ ...prev, page: "1", type: next }))}
        onChangeCampaign={(next) => {
          const campaignId = String(next || "");
          setFilters((prev) => {
            const formStillValid = formOptions.some(
              (form) => form.value === prev.formId && (!campaignId || form.campaignId === campaignId),
            );
            return {
              ...prev,
              page: "1",
              campaignId,
              formId: formStillValid ? prev.formId : "",
            };
          });
        }}
        onChangeForm={(next) => setFilters((prev) => ({ ...prev, page: "1", formId: String(next || "") }))}
        moreFilters={filters}
        onChangeMoreFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: "1" }))}
        onChangeSort={(field, order) =>
          setFilters((prev) => ({ ...prev, page: "1", sort: field, order }))
        }
        onClearFilters={clearFilters}
      />

      <DonorsTable
        items={items}
        loading={loading}
        pagination={pagination}
        returnQuery={returnQuery}
        sort={filters.sort}
        order={filters.order}
        hasActiveFilters={hasActiveFilters}
        onSort={(field) =>
          setFilters((prev) => ({
            ...prev,
            page: "1",
            sort: field,
            order: prev.sort === field ? (prev.order === "asc" ? "desc" : "asc") : "desc",
          }))
        }
        onClearFilters={clearFilters}
        onPrevPage={() => setFilters((prev) => ({ ...prev, page: String(Math.max(1, currentPage - 1)) }))}
        onNextPage={() => setFilters((prev) => ({ ...prev, page: String(Math.min(totalPages, currentPage + 1)) }))}
        onPageChange={(next) => setFilters((prev) => ({ ...prev, page: String(next) }))}
        onPageSizeChange={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: String(next) }))}
        onViewDetails={(donor) => {
          if (!donor?.key) return;
          router.push(`/admin/donors/${encodeURIComponent(donor.key)}${returnQuery}`);
        }}
        onEditProfile={(donor) => {
          setProfileMode("edit");
          setProfileDonor(donor || null);
          setProfileOpen(true);
        }}
        onToggleStatus={(donor) => {
          setConfirmDonor(donor || null);
          setConfirmStatusOpen(true);
        }}
        onSendEmail={(donor) => {
          setEmailDonor(donor || null);
          setEmailOpen(true);
        }}
      />

      <ConfirmDialog
        open={confirmStatusOpen}
        title={String(confirmDonor?.status || "").toLowerCase() === "active" ? "Suspend donor?" : "Activate donor?"}
        description={
          confirmDonor
            ? `${String(confirmDonor?.status || "").toLowerCase() === "active" ? "Suspend" : "Activate"} ${String(confirmDonor?.name || confirmDonor?.email || "this donor")}?`
            : "Change donor status?"
        }
        confirmText={String(confirmDonor?.status || "").toLowerCase() === "active" ? "Suspend" : "Activate"}
        loading={confirmStatusLoading}
        onConfirm={confirmToggleStatus}
        onClose={() => {
          if (confirmStatusLoading) return;
          setConfirmStatusOpen(false);
          setConfirmDonor(null);
        }}
      />

      <SendDonorEmailModal
        open={emailOpen}
        donor={emailDonor}
        onClose={() => {
          setEmailOpen(false);
          setEmailDonor(null);
        }}
        onSent={() => {
          setEmailOpen(false);
          setEmailDonor(null);
        }}
      />

      <EditDonorProfileModal
        open={profileOpen}
        mode={profileMode}
        donorKey={profileMode === "edit" ? profileDonor?.key : ""}
        donor={profileDonor}
        onClose={() => {
          setProfileOpen(false);
          setProfileDonor(null);
          setProfileMode("edit");
        }}
        onSaved={(fresh) => {
          if (profileMode === "edit" && fresh) {
            const normalized = normalizeDonor(fresh);
            setItems((prev) =>
              (Array.isArray(prev) ? prev : []).map((item) => (item?.key === normalized.key ? { ...item, ...normalized } : item))
            );
          }
          setProfileOpen(false);
          setProfileDonor(null);
          setProfileMode("edit");
          refresh();
        }}
      />
    </main>
  );
}
export default AdminDonorsPage;
