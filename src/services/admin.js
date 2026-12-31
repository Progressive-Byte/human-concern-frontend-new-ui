import { adminApiRequest } from "./api";
import { cachedAdminGet, clearAdminCache } from "./adminCache";
import { apiBase } from "@/utils/constants";

// Admin API service layer.
// Each function returns the parsed response from the backend and is responsible for building the request URL + query params.

// -----------------------------
// Campaigns
// -----------------------------
export function getAdminCampaigns({ page, limit, sort, order, q, status, options, ...filters } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (options === true || options === "true") params.set("options", "true");
  for (const key of ["goal", "createdFrom", "createdTo"]) {
    if (filters[key]) params.set(key, String(filters[key]));
  }

  const query = params.toString();
  const endpoint = query ? `/admin/campaigns?${query}` : "/admin/campaigns";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function createAdminCampaign(payload) {
  return adminApiRequest("/admin/campaigns", { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminCampaignById(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}`, { method: "GET" });
}

export function updateAdminCampaign(campaignId, payload) {
  return adminApiRequest(`/admin/campaigns/${campaignId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function publishAdminCampaign(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/publish`, { method: "POST" });
}

export function unpublishAdminCampaign(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/unpublish`, { method: "POST" });
}

export function archiveAdminCampaign(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/archive`, { method: "POST" });
}

export function restoreAdminCampaign(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/restore`, { method: "POST" });
}

export function getAdminCampaignUpdates(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/updates`, { method: "GET", cache: "no-store" });
}

export function createAdminCampaignUpdate(campaignId, payload) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/updates`, { method: "POST", body: JSON.stringify(payload) });
}

export function editAdminCampaignUpdate(campaignId, updateId, payload) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/updates/${updateId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function publishAdminCampaignUpdate(campaignId, updateId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/updates/${updateId}/publish`, { method: "POST" });
}

export function unpublishAdminCampaignUpdate(campaignId, updateId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/updates/${updateId}/unpublish`, { method: "POST" });
}

export function deleteAdminCampaignUpdate(campaignId, updateId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/updates/${updateId}`, { method: "DELETE" });
}

export function uploadAdminCampaignUpdateImage(campaignId, file) {
  const body = new FormData();
  body.append("file", file);
  return adminApiRequest(`/admin/campaigns/${campaignId}/updates/image`, { method: "POST", body });
}

// -----------------------------
// Forms
// -----------------------------
export function getAdminForms({ page, limit, sort, order, q, status, campaignId, formKind, options, ...filters } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (typeof campaignId === "string" && campaignId.trim()) params.set("campaignId", campaignId.trim());
  if (typeof formKind === "string" && formKind.trim()) params.set("formKind", formKind.trim());
  if (options === true || options === "true") params.set("options", "true");
  for (const key of ["designationId", "causeId", "zakat"]) {
    if (filters[key]) params.set(key, String(filters[key]));
  }

  const query = params.toString();
  const endpoint = query ? `/admin/forms?${query}` : "/admin/forms";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminCampaignForms(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/forms`, { method: "GET" });
}

/* Thank-you page "Support other urgent appeals!" list. Form ids are in display order. */
export function getAdminThankYouAppeals() {
  return adminApiRequest("/admin/forms/thank-you-appeals", { method: "GET" });
}

export function updateAdminThankYouAppeals(payload) {
  return adminApiRequest("/admin/forms/thank-you-appeals", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

// -----------------------------
// Categories
// -----------------------------
export function getAdminCategories({ page, limit, sort, order, q, status } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());

  const query = params.toString();
  const endpoint = query ? `/admin/categories?${query}` : "/admin/categories";

  return cachedAdminGet(`categories:${endpoint}`, () => adminApiRequest(endpoint, { method: "GET" }), 30000);
}

export function createAdminCategory(payload) {
  clearAdminCache("categories:");
  return adminApiRequest("/admin/categories", { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminCategoryById(categoryId) {
  return adminApiRequest(`/admin/categories/${categoryId}`, { method: "GET" });
}

export function updateAdminCategory(categoryId, payload) {
  clearAdminCache("categories:");
  return adminApiRequest(`/admin/categories/${categoryId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function deleteAdminCategory(categoryId) {
  clearAdminCache("categories:");
  return adminApiRequest(`/admin/categories/${categoryId}`, { method: "DELETE" });
}

export function archiveAdminCategory(categoryId) {
  clearAdminCache("categories:");
  return adminApiRequest(`/admin/categories/${categoryId}/archive`, { method: "POST" });
}

export function restoreAdminCategory(categoryId) {
  clearAdminCache("categories:");
  return adminApiRequest(`/admin/categories/${categoryId}/restore`, { method: "POST" });
}

export function createAdminCampaignForm(campaignId, payload) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/forms`, { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminFormById(formId) {
  return cachedAdminGet(`form:${formId}`, () => adminApiRequest(`/admin/forms/${formId}`, { method: "GET" }));
}

export function getAdminFormBasics(formId) {
  return cachedAdminGet(`form-basics:${formId}`, () => adminApiRequest(`/admin/forms/${formId}/basics`, { method: "GET" }));
}

export function updateAdminFormBasics(formId, payload) {
  const isFormDataBody = typeof FormData !== "undefined" && payload instanceof FormData;
  return adminApiRequest(`/admin/forms/${formId}/basics`, { method: "PATCH", body: isFormDataBody ? payload : JSON.stringify(payload) });
}

export function getAdminFormGoalsDates(formId, options = {}) {
  return cachedAdminGet(`form-goals:${formId}`, () =>
    adminApiRequest(`/admin/forms/${formId}/goals-dates`, { method: "GET", ...(options || {}) })
  );
}

export function updateAdminFormGoalsDates(formId, payload) {
  return adminApiRequest(`/admin/forms/${formId}/goals-dates`, { method: "PATCH", body: JSON.stringify(payload) });
}

// Public display settings live in their own block, so saving them never touches goals/dates.
export function getAdminFormPublicDisplay(formId) {
  return cachedAdminGet(`form-public-display:${formId}`, () =>
    adminApiRequest(`/admin/forms/${formId}/public-display`, { method: "GET" })
  );
}

export function updateAdminFormPublicDisplay(formId, payload) {
  return adminApiRequest(`/admin/forms/${formId}/public-display`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function publishAdminForm(formId) {
  return adminApiRequest(`/admin/forms/${formId}/publish`, { method: "POST" });
}

export function unpublishAdminForm(formId) {
  return adminApiRequest(`/admin/forms/${formId}/unpublish`, { method: "POST" });
}

export function archiveAdminForm(formId) {
  return adminApiRequest(`/admin/forms/${formId}/archive`, { method: "POST" });
}

export function restoreAdminForm(formId) {
  return adminApiRequest(`/admin/forms/${formId}/restore`, { method: "POST" });
}

// Simple forms: amounts and purposes only, so one small sub-resource covers all of it.
export function createAdminSimpleForm(campaignId, payload) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/simple-forms`, { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminFormSimple(formId) {
  return adminApiRequest(`/admin/forms/${formId}/simple`, { method: "GET" });
}

// Saves the draft only; the published copy changes on publishAdminForm.
export function updateAdminFormSimple(formId, payload) {
  return adminApiRequest(`/admin/forms/${formId}/simple`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function discardAdminSimpleForm(formId) {
  return adminApiRequest(`/admin/forms/${formId}/simple/discard`, { method: "POST" });
}

// A short-lived token for the public site's preview tab. It freezes the draft, so nothing changes.
export function createAdminSimpleFormPreviewLink(formId) {
  return adminApiRequest(`/admin/forms/${formId}/preview-link`, { method: "POST" });
}

// -----------------------------
// Causes
// -----------------------------
export function getAdminCauses({ page, limit, sort, order, q, status, enabled } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (enabled !== undefined && enabled !== null && String(enabled).trim()) params.set("enabled", String(enabled).trim());

  const query = params.toString();
  const endpoint = query ? `/admin/causes?${query}` : "/admin/causes";

  return cachedAdminGet(`causes:${endpoint}`, () => adminApiRequest(endpoint, { method: "GET" }), 30000);
}

export function createAdminCause(payload) {
  clearAdminCache("causes:");
  return adminApiRequest("/admin/causes", { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminCauseById(causeId) {
  return adminApiRequest(`/admin/causes/${causeId}`, { method: "GET" });
}

export function updateAdminCause(causeId, payload) {
  clearAdminCache("causes:");
  return adminApiRequest(`/admin/causes/${causeId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function deleteAdminCause(causeId) {
  clearAdminCache("causes:");
  return adminApiRequest(`/admin/causes/${causeId}`, { method: "DELETE" });
}

export function archiveAdminCause(causeId) {
  clearAdminCache("causes:");
  return adminApiRequest(`/admin/causes/${causeId}/archive`, { method: "POST" });
}

export function restoreAdminCause(causeId) {
  clearAdminCache("causes:");
  return adminApiRequest(`/admin/causes/${causeId}/restore`, { method: "POST" });
}

// -----------------------------
// Designations
// -----------------------------
export function getAdminDesignations({ page, limit, sort, order, q, status } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());

  const query = params.toString();
  const endpoint = query ? `/admin/designations?${query}` : "/admin/designations";

  return cachedAdminGet(`designations:${endpoint}`, () => adminApiRequest(endpoint, { method: "GET" }), 30000);
}

export function createAdminDesignation(payload) {
  clearAdminCache("designations:");
  return adminApiRequest("/admin/designations", { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminDesignationById(designationId) {
  return adminApiRequest(`/admin/designations/${designationId}`, { method: "GET" });
}

export function updateAdminDesignation(designationId, payload) {
  clearAdminCache("designations:");
  return adminApiRequest(`/admin/designations/${designationId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function archiveAdminDesignation(designationId) {
  clearAdminCache("designations:");
  return adminApiRequest(`/admin/designations/${designationId}/archive`, { method: "POST" });
}

export function restoreAdminDesignation(designationId) {
  clearAdminCache("designations:");
  return adminApiRequest(`/admin/designations/${designationId}/restore`, { method: "POST" });
}

// -----------------------------
// Objectives
// -----------------------------
export function getAdminObjectives({ page, limit, sort, order, q, status, ramadanOnly } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (ramadanOnly !== undefined && ramadanOnly !== null && String(ramadanOnly).trim()) params.set("ramadanOnly", String(ramadanOnly).trim());

  const query = params.toString();
  const endpoint = query ? `/admin/objectives?${query}` : "/admin/objectives";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function createAdminObjective(payload) {
  return adminApiRequest("/admin/objectives", { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminObjectiveById(objectiveId) {
  return adminApiRequest(`/admin/objectives/${objectiveId}`, { method: "GET" });
}

export function updateAdminObjective(objectiveId, payload) {
  return adminApiRequest(`/admin/objectives/${objectiveId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function archiveAdminObjective(objectiveId) {
  return adminApiRequest(`/admin/objectives/${objectiveId}/archive`, { method: "POST" });
}

export function restoreAdminObjective(objectiveId) {
  return adminApiRequest(`/admin/objectives/${objectiveId}/restore`, { method: "POST" });
}

// -----------------------------
// Donors
// -----------------------------
export function getAdminDonors({ page, limit, sort, order, q, status, type, campaignId, formId, ...filters } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (typeof type === "string" && type.trim()) params.set("type", type.trim());
  if (typeof campaignId === "string" && campaignId.trim()) params.set("campaignId", campaignId.trim());
  if (typeof formId === "string" && formId.trim()) params.set("formId", formId.trim());

  for (const key of ["recurring", "minTotal", "maxTotal", "lastDonation"]) {
    if (filters[key]) params.set(key, String(filters[key]));
  }

  const query = params.toString();
  const endpoint = query ? `/admin/donors?${query}` : "/admin/donors";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminDonorsSummary() {
  return adminApiRequest("/admin/donors/summary", { method: "GET" });
}

export function getAdminDonorByKey(donorKey) {
  return adminApiRequest(`/admin/donors/${donorKey}`, { method: "GET" });
}

export function getAdminDonorDonations(donorKey, { page, limit, sort, order, from, to, status } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof from === "string" && from.trim()) params.set("from", from.trim());
  if (typeof to === "string" && to.trim()) params.set("to", to.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());

  const query = params.toString();
  const endpoint = query ? `/admin/donors/${donorKey}/donations?${query}` : `/admin/donors/${donorKey}/donations`;

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminDonorCauses(donorKey) {
  return adminApiRequest(`/admin/donors/${donorKey}/causes`, { method: "GET" });
}

export function getAdminDonorSchedules(donorKey, { status, page, limit } = {}) {
  const params = new URLSearchParams();
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());

  const query = params.toString();
  const endpoint = query ? `/admin/donors/${donorKey}/schedules?${query}` : `/admin/donors/${donorKey}/schedules`;

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminDonorBreakdown(donorKey) {
  return adminApiRequest(`/admin/donors/${donorKey}/breakdown`, { method: "GET" });
}

export function getAdminDonorActivity(donorKey, { page, limit } = {}) {
  const params = new URLSearchParams();
  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());

  const query = params.toString();
  const endpoint = query ? `/admin/donors/${donorKey}/activity?${query}` : `/admin/donors/${donorKey}/activity`;

  return adminApiRequest(endpoint, { method: "GET" });
}

export function updateAdminDonorStatus(donorKey, payload) {
  return adminApiRequest(`/admin/donors/${donorKey}/status`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function updateAdminDonor(donorKey, payload) {
  return adminApiRequest(`/admin/donors/${donorKey}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function sendAdminDonorEmail(donorKey, payload) {
  return adminApiRequest(`/admin/donors/${donorKey}/email`, { method: "POST", body: JSON.stringify(payload) });
}

// -----------------------------
// Donations / Transactions
// -----------------------------
export function getAdminDonations({ page, limit, sort, order, q, status, from, to, currency, campaignId, causeId } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (typeof from === "string" && from.trim()) params.set("from", from.trim());
  if (typeof to === "string" && to.trim()) params.set("to", to.trim());
  if (typeof currency === "string" && currency.trim()) params.set("currency", currency.trim());
  if (typeof campaignId === "string" && campaignId.trim()) params.set("campaignId", campaignId.trim());
  if (typeof causeId === "string" && causeId.trim()) params.set("causeId", causeId.trim());

  const query = params.toString();
  const endpoint = query ? `/admin/donations?${query}` : "/admin/donations";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminDonationsSummary({ q, status, from, to, currency, campaignId, causeId } = {}) {
  const params = new URLSearchParams();
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (typeof from === "string" && from.trim()) params.set("from", from.trim());
  if (typeof to === "string" && to.trim()) params.set("to", to.trim());
  if (typeof currency === "string" && currency.trim()) params.set("currency", currency.trim());
  if (typeof campaignId === "string" && campaignId.trim()) params.set("campaignId", campaignId.trim());
  if (typeof causeId === "string" && causeId.trim()) params.set("causeId", causeId.trim());

  const query = params.toString();
  const endpoint = query ? `/admin/donations/summary?${query}` : "/admin/donations/summary";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminDonationsExportUrl({ sort, order, q, status, from, to, currency, campaignId, causeId } = {}) {
  const params = new URLSearchParams();
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (typeof from === "string" && from.trim()) params.set("from", from.trim());
  if (typeof to === "string" && to.trim()) params.set("to", to.trim());
  if (typeof currency === "string" && currency.trim()) params.set("currency", currency.trim());
  if (typeof campaignId === "string" && campaignId.trim()) params.set("campaignId", campaignId.trim());
  if (typeof causeId === "string" && causeId.trim()) params.set("causeId", causeId.trim());

  const query = params.toString();
  return query ? `/admin/donations/export?${query}` : "/admin/donations/export";
}

export function getAdminTransactions({ page, limit, sort, order, q, status, provider, reconciled, campaignId, formId, from, to, ...filters } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (typeof provider === "string" && provider.trim()) params.set("provider", provider.trim());
  if (typeof reconciled === "string" && reconciled.trim()) params.set("reconciled", reconciled.trim());

  if (typeof reconciled === "boolean") params.set("reconciled", reconciled ? "true" : "false");

  if (typeof campaignId === "string" && campaignId.trim()) params.set("campaignId", campaignId.trim());
  if (typeof formId === "string" && formId.trim()) params.set("formId", formId.trim());

  if (typeof from === "string" && from.trim()) params.set("from", from.trim());
  if (typeof to === "string" && to.trim()) params.set("to", to.trim());

  for (const key of ["causeId", "designationId", "paymentType", "currency", "source"]) {
    if (filters[key]) params.set(key, String(filters[key]));
  }

  const query = params.toString();
  const endpoint = query ? `/admin/transactions?${query}` : "/admin/transactions";

  return adminApiRequest(endpoint, { method: "GET" });
}

/* One transaction, for the admin details page (includes UTM attribution). */
export function getAdminTransaction(transactionId) {
  return adminApiRequest(`/admin/transactions/${encodeURIComponent(String(transactionId || "").trim())}`, {
    method: "GET",
  });
}

/* The fields the Excel export picker offers. */
export function getAdminTransactionExportFields() {
  return adminApiRequest("/admin/transactions/export-fields", { method: "GET" });
}

/* Relative URL so the download helper can attach the admin token and stream the file. */
export function getAdminTransactionExportUrl(transactionId, { fields = [], format = "xlsx" } = {}) {
  const params = new URLSearchParams();
  params.set("format", format);
  if (Array.isArray(fields) && fields.length) params.set("fields", fields.join(","));
  return `/admin/transactions/${encodeURIComponent(String(transactionId || "").trim())}/export?${params.toString()}`;
}

/** Downloads one transaction's Excel export. The file is binary, so it goes through a blob. */
export async function downloadAdminTransactionExport(transactionId, { fields = [], format = "xlsx" } = {}) {
  const token = getAdminCookie("adminToken");
  const url = getAdminTransactionExportUrl(transactionId, { fields, format });

  const res = await fetch(`${apiBase}${url.replace(/^\//, "")}`, {
    method: "GET",
    credentials: "omit",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(`Download failed with status ${res.status}`);

  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") || "";
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const filename = match ? match[1] : `transaction-${transactionId}.${format}`;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

/** Opens the transaction's generated receipt PDF in a new tab. */
export async function openAdminTransactionReceipt(transactionId) {
  const token = getAdminCookie("adminToken");
  const res = await fetch(
    `${apiBase}admin/transactions/${encodeURIComponent(String(transactionId || "").trim())}/receipt`,
    {
      method: "GET",
      credentials: "omit",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
  if (!res.ok) throw new Error("Could not open receipt");

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.target = "_blank";
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
}

export function sendTransactionReceipt({ donationId, transactionId } = {}) {
  const body = { donationId };
  if (transactionId) body.transactionId = transactionId;

  return adminApiRequest("/admin/transactions/send-receipt", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getAdminSchedules({ page, limit, sort, order, q, status, ...filters } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());

  for (const key of ["campaignId", "formId", "causeId", "designationId", "frequency", "nextDue", "currency", "source"]) {
    if (filters[key]) params.set(key, String(filters[key]));
  }

  const query = params.toString();
  const endpoint = query ? `/admin/schedules?${query}` : "/admin/schedules";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminScheduleByDonationId(donationId, params = {}) {
  const sp = new URLSearchParams();
  ["activityPage", "activityLimit", "historyPage", "historyLimit", "historyStatus"].forEach((key) => {
    const value = params?.[key];
    if (value !== undefined && value !== null && String(value).trim()) sp.set(key, String(value).trim());
  });
  const query = sp.toString();
  return adminApiRequest(`/admin/schedules/${donationId}${query ? `?${query}` : ""}`, { method: "GET" });
}

export function cancelAdminSchedule(donationId) {
  return adminApiRequest(`/admin/schedules/${donationId}/cancel`, { method: "POST" });
}

export function retryAdminScheduleInstallment({ donationId, installmentId } = {}) {
  return adminApiRequest(
    `/admin/schedules/${donationId}/installments/${installmentId}/retry`,
    { method: "POST" },
  );
}

// -----------------------------
// Fund Breakdown
// -----------------------------
function buildFundBreakdownParams({ page, limit, sort, order, q, currency, campaignIds, formIds, from, to } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof currency === "string" && currency.trim()) params.set("currency", currency.trim());
  if (typeof from === "string" && from.trim()) params.set("from", from.trim());
  if (typeof to === "string" && to.trim()) params.set("to", to.trim());
  if (Array.isArray(campaignIds) && campaignIds.length) params.set("campaignIds", campaignIds.join(","));
  if (Array.isArray(formIds) && formIds.length) params.set("formIds", formIds.join(","));

  return params;
}

export function getAdminFundBreakdown(options = {}) {
  const query = buildFundBreakdownParams(options).toString();
  const endpoint = query ? `/admin/fund-breakdown?${query}` : "/admin/fund-breakdown";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminFundDetail(fundCode, options = {}) {
  const query = buildFundBreakdownParams(options).toString();
  const segment = encodeURIComponent(String(fundCode || "unassigned"));
  const endpoint = query
    ? `/admin/fund-breakdown/${segment}?${query}`
    : `/admin/fund-breakdown/${segment}`;

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminSettingsGeneral() {
  return cachedAdminGet("settings-general", () => adminApiRequest("/admin/settings/general", { method: "GET" }), 60000);
}

export function updateAdminSettingsGeneral(payload) {
  clearAdminCache("settings-");
  return adminApiRequest("/admin/settings/general", { method: "PATCH", body: JSON.stringify(payload) });
}

export function getAdminSettingsNotifications() {
  return adminApiRequest("/admin/settings/notifications", { method: "GET" });
}

export function updateAdminSettingsNotifications(payload) {
  return adminApiRequest("/admin/settings/notifications", { method: "PATCH", body: JSON.stringify(payload) });
}

export function getAdminSettingsSecurity() {
  return adminApiRequest("/admin/settings/security", { method: "GET" });
}

export function updateAdminSettingsSecurity(payload) {
  return adminApiRequest("/admin/settings/security", { method: "PATCH", body: JSON.stringify(payload) });
}

// -----------------------------
// Notifications (personal inbox — no permission needed)
// -----------------------------
export function getAdminNotifications({ page, limit, filter } = {}) {
  const params = new URLSearchParams();
  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (filter === "unread") params.set("filter", "unread");
  const query = params.toString();
  const endpoint = query ? `/admin/notifications?${query}` : "/admin/notifications";
  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminNotificationsUnreadCount() {
  return adminApiRequest("/admin/notifications/unread-count", { method: "GET" });
}

export function markAdminNotificationRead(notificationId) {
  return adminApiRequest(`/admin/notifications/${notificationId}/read`, { method: "POST" });
}

export function markAllAdminNotificationsRead() {
  return adminApiRequest("/admin/notifications/read-all", { method: "POST" });
}

export function changeAuthPassword(payload) {
  return adminApiRequest("/auth/change-password", { method: "POST", body: JSON.stringify(payload) });
}

export function changeAdminPassword(payload) {
  return adminApiRequest("/admin/auth/change-password", { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminSettingsBranding() {
  return adminApiRequest("/admin/settings/branding", { method: "GET" });
}

export function updateAdminSettingsBranding(payload) {
  return adminApiRequest("/admin/settings/branding", { method: "PATCH", body: JSON.stringify(payload) });
}

export function uploadAdminBrandingLogo(file) {
  const body = new FormData();
  body.append("file", file);
  return adminApiRequest("/admin/settings/branding/logo", { method: "POST", body });
}

export function deleteAdminBrandingLogo() {
  return adminApiRequest("/admin/settings/branding/logo", { method: "DELETE" });
}

export function uploadAdminBrandingFavicon(file) {
  const body = new FormData();
  body.append("file", file);
  return adminApiRequest("/admin/settings/branding/favicon", { method: "POST", body });
}

export function deleteAdminBrandingFavicon() {
  return adminApiRequest("/admin/settings/branding/favicon", { method: "DELETE" });
}

export function getAdminSettingsHomepage() {
  return adminApiRequest("/admin/settings/homepage", { method: "GET" });
}

export function updateAdminSettingsHomepage(payload) {
  return adminApiRequest("/admin/settings/homepage", { method: "PATCH", body: JSON.stringify(payload) });
}

export function uploadAdminHomepageMedia(file) {
  const body = new FormData();
  body.append("file", file);
  return adminApiRequest("/admin/settings/homepage/media", { method: "POST", body });
}

export function getAdminTranslationSettings() {
  return adminApiRequest("/admin/settings/translation", { method: "GET" });
}

export function updateAdminTranslationSettings(payload) {
  return adminApiRequest("/admin/settings/translation", { method: "PATCH", body: JSON.stringify(payload) });
}

export function translateAdminTranslation({ locale, keys } = {}) {
  const body = { locale };
  if (Array.isArray(keys) && keys.length) body.keys = keys;
  return adminApiRequest("/admin/settings/translation/translate", { method: "POST", body: JSON.stringify(body) });
}

export function getAdminExportEntities() {
  return adminApiRequest("/admin/data-export/entities", { method: "GET" });
}

export function createAdminExportJob(payload) {
  return adminApiRequest("/admin/data-export/jobs", { method: "POST", body: JSON.stringify(payload) });
}

export function getAdminExportJobs({ limit } = {}) {
  const query = limit ? `?limit=${encodeURIComponent(limit)}` : "";
  return adminApiRequest(`/admin/data-export/jobs${query}`, { method: "GET" });
}

/** Deletes a finished export job and its file. */
export function deleteAdminExport(jobId) {
  return adminApiRequest(`/admin/data-export/jobs/${encodeURIComponent(String(jobId || "").trim())}`, { method: "DELETE" });
}

function getAdminCookie(name) {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

/** Downloads a completed export via blob (the file is binary for xlsx/pdf). */
export async function downloadAdminExport(jobId) {
  const token = getAdminCookie("adminToken");
  const res = await fetch(`${apiBase}admin/data-export/jobs/${jobId}/download`, {
    method: "GET",
    credentials: "omit",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(`Download failed with status ${res.status}`);

  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") || "";
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const filename = match ? match[1] : `export-${jobId}`;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  return filename;
}

export function getAdminSettingsPayment() {
  return cachedAdminGet("settings-payment", () => adminApiRequest("/admin/settings/payment", { method: "GET" }), 60000);
}

export function getAdminSettingsEmail() {
  return adminApiRequest("/admin/settings/email", { method: "GET" });
}

export function updateAdminSettingsEmail(payload) {
  return adminApiRequest("/admin/settings/email", { method: "PATCH", body: JSON.stringify(payload) });
}

export function sendAdminSettingsTestEmail({ to } = {}) {
  const body = {};
  if (typeof to === "string" && to.trim()) body.to = to.trim();
  return adminApiRequest("/admin/settings/email/test", { method: "POST", body: JSON.stringify(body) });
}

export function getAdminPaymentOrchestration() {
  return adminApiRequest("/admin/settings/payment/orchestration", { method: "GET" });
}

export function updateAdminPaymentOrchestration(payload) {
  clearAdminCache("settings-");
  return adminApiRequest("/admin/settings/payment/orchestration", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getAdminSettingsExchangeRates() {
  return cachedAdminGet("settings-rates", () => adminApiRequest("/admin/settings/exchange-rates", { method: "GET" }), 60000);
}

export function updateAdminSettingsExchangeRates(payload) {
  clearAdminCache("settings-");
  return adminApiRequest("/admin/settings/exchange-rates", { method: "PUT", body: JSON.stringify(payload) });
}

export function syncAdminSettingsExchangeRates() {
  clearAdminCache("settings-");
  return adminApiRequest("/admin/settings/exchange-rates/sync", { method: "POST" });
}

export function updateAdminPaymentGatewayConfiguration(provider, payload) {
  clearAdminCache("settings-");
  return adminApiRequest(`/admin/settings/payment/gateways/${provider}/configuration`, { method: "PUT", body: JSON.stringify(payload) });
}

export function updateAdminPaymentGatewayConfigurationExtended(provider, payload) {
  clearAdminCache("settings-");
  const extended = { ...(payload || {}) };
  if (extended.priority === undefined) extended.priority = 50;
  if (!Array.isArray(extended.regionTags)) {
    extended.regionTags = [];
  } else {
    extended.regionTags = extended.regionTags
      .map((t) => String(t || "").trim())
      .filter((t) => t.length > 0 && t.length <= 20)
      .slice(0, 20);
  }
  if (!Array.isArray(extended.supportedCurrencies)) extended.supportedCurrencies = ["USD"];
  if (!extended.defaultCurrency && Array.isArray(extended.supportedCurrencies) && extended.supportedCurrencies[0]) {
    extended.defaultCurrency = extended.supportedCurrencies[0];
  }
  if (extended.feeBps === undefined) extended.feeBps = 0;
  if (!extended.merchantCountry) extended.merchantCountry = "";
  if (extended.scaThresholdsByCurrency === undefined || extended.scaThresholdsByCurrency === null || typeof extended.scaThresholdsByCurrency !== "object") {
    extended.scaThresholdsByCurrency = {};
  }
  if (!extended.environment) extended.environment = "AUTO-INFER";
  if (!extended.description) extended.description = "";
  if (!extended.adminNotes) extended.adminNotes = extended.description || "";
  if (extended.isDefault === undefined) extended.isDefault = false;
  return updateAdminPaymentGatewayConfiguration(provider, extended);
}

export function setAdminPaymentGatewayEnabled(provider, enabled, configurationId, extra) {
  const body = { enabled: Boolean(enabled), configurationId };
  if (extra && typeof extra === "object") Object.assign(body, extra);
  return adminApiRequest(`/admin/settings/payment/gateways/${provider}/enabled`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function setAdminPaymentGatewayEnabledExtended(provider, enabled, configurationId, extra) {
  const extendedExtra = { ...(extra || {}) };
  if (extendedExtra.isDefault !== undefined) {
    // allow setting default flag along with enable
  }
  return setAdminPaymentGatewayEnabled(provider, enabled, configurationId, extendedExtra);
}

export function setAdminPaymentGatewayDefault(provider, configurationId) {
  return setAdminPaymentGatewayEnabledExtended(provider, true, configurationId, { isDefault: true });
}

export function disconnectAdminPaymentGateway(provider, configurationId) {
  return adminApiRequest(`/admin/settings/payment/gateways/${provider}/disconnect`, {
    method: "POST",
    body: JSON.stringify(configurationId ? { configurationId } : {}),
  });
}

export function runGatewayHealthCanary(provider, configurationId, options = {}) {
  const body = {
    amountMinor: options.amountMinor ?? 100,
    currency: options.currency ?? "USD",
    testMode: options.testMode ?? true,
  };
  return adminApiRequest(`/admin/gateway-health/${provider}/${configurationId}/canary`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getAdminSettingsPaymentExtended() {
  return getAdminSettingsPayment();
}

export function setAdminSavedCardsConfiguration(configurationId) {
  return adminApiRequest("/admin/settings/payment/saved-cards-configuration", {
    method: "PATCH",
    body: JSON.stringify({ configurationId }),
  });
}

// -----------------------------
// Add-ons
// -----------------------------
export function getAdminAddOns({ page, limit, sort, order, q, status, enabled } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());
  if (enabled !== undefined && enabled !== null && String(enabled).trim()) params.set("enabled", String(enabled).trim());

  const query = params.toString();
  const endpoint = query ? `/admin/add-ons?${query}` : "/admin/add-ons";

  return cachedAdminGet(`addons:${endpoint}`, () => adminApiRequest(endpoint, { method: "GET" }), 30000);
}

export function getAdminAddOnById(addOnId) {
  return adminApiRequest(`/admin/add-ons/${addOnId}`, { method: "GET" });
}

export function createAdminAddOn(payload) {
  clearAdminCache("addons:");
  return adminApiRequest("/admin/add-ons", { method: "POST", body: JSON.stringify(payload) });
}

export function updateAdminAddOn(addOnId, payload) {
  clearAdminCache("addons:");
  return adminApiRequest(`/admin/add-ons/${addOnId}`, { method: "PUT", body: JSON.stringify(payload) });
}

export function archiveAdminAddOn(addOnId) {
  clearAdminCache("addons:");
  return adminApiRequest(`/admin/add-ons/${addOnId}/archive`, { method: "POST" });
}

export function restoreAdminAddOn(addOnId) {
  clearAdminCache("addons:");
  return adminApiRequest(`/admin/add-ons/${addOnId}/restore`, { method: "POST" });
}

export function enableAdminAddOn(addOnId) {
  clearAdminCache("addons:");
  return adminApiRequest(`/admin/add-ons/${addOnId}/enable`, { method: "POST" });
}

export function disableAdminAddOn(addOnId) {
  clearAdminCache("addons:");
  return adminApiRequest(`/admin/add-ons/${addOnId}/disable`, { method: "POST" });
}

export function toggleAdminAddOn(addOnId, enabled) {
  if (Boolean(enabled)) return enableAdminAddOn(addOnId);
  return disableAdminAddOn(addOnId);
}

// -----------------------------
// Form Sub-Resources
// -----------------------------
export function getAdminFormCauses(formId) {
  return cachedAdminGet(`form-causes:${formId}`, () => adminApiRequest(`/admin/forms/${formId}/causes`, { method: "GET" }));
}

export function updateAdminFormCauses(formId, payload) {
  return adminApiRequest(`/admin/forms/${formId}/causes`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function getAdminFormObjectives(formId) {
  return adminApiRequest(`/admin/forms/${formId}/objectives`, { method: "GET" });
}

export function updateAdminFormObjectives(formId, payload) {
  return adminApiRequest(`/admin/forms/${formId}/objectives`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function getAdminFormAddons(formId) {
  return cachedAdminGet(`form-addons:${formId}`, () => adminApiRequest(`/admin/forms/${formId}/addons`, { method: "GET" }));
}

export function updateAdminFormAddons(formId, payload) {
  return adminApiRequest(`/admin/forms/${formId}/addons`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function getAdminFormMedia(formId) {
  return cachedAdminGet(`form-media:${formId}`, () => adminApiRequest(`/admin/forms/${formId}/media`, { method: "GET" }));
}

export function updateAdminFormMedia(formId, body) {
  return adminApiRequest(`/admin/forms/${formId}/media`, { method: "PATCH", body });
}

export function getAdminFormUnavailablePage(formId) {
  return cachedAdminGet(`form-unavailable:${formId}`, () =>
    adminApiRequest(`/admin/forms/${formId}/unavailable-page`, { method: "GET" })
  );
}

export function updateAdminFormUnavailablePage(formId, payload) {
  return adminApiRequest(`/admin/forms/${formId}/unavailable-page`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function getAdminFormReview(formId, options = {}) {
  return cachedAdminGet(`form-review:${formId}`, () =>
    adminApiRequest(`/admin/forms/${formId}/review`, { method: "GET", ...(options || {}) })
  );
}

// -----------------------------
// Audit Logs
// -----------------------------
export function getAdminAuditLogs({
  page,
  limit,
  sort,
  q,
  actorId,
  actorEmail,
  action,
  actionPrefix,
  targetType,
  targetId,
  requestId,
  ip,
  from,
  to,
} = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof actorId === "string" && actorId.trim()) params.set("actorId", actorId.trim());
  if (typeof actorEmail === "string" && actorEmail.trim()) params.set("actorEmail", actorEmail.trim());
  if (typeof action === "string" && action.trim()) params.set("action", action.trim());
  if (typeof actionPrefix === "string" && actionPrefix.trim()) params.set("actionPrefix", actionPrefix.trim());
  if (typeof targetType === "string" && targetType.trim()) params.set("targetType", targetType.trim());
  if (typeof targetId === "string" && targetId.trim()) params.set("targetId", targetId.trim());
  if (typeof requestId === "string" && requestId.trim()) params.set("requestId", requestId.trim());
  if (typeof ip === "string" && ip.trim()) params.set("ip", ip.trim());
  if (typeof from === "string" && from.trim()) params.set("from", from.trim());
  if (typeof to === "string" && to.trim()) params.set("to", to.trim());

  const query = params.toString();
  const endpoint = query ? `/admin/audit-logs?${query}` : "/admin/audit-logs";
  return adminApiRequest(endpoint, { method: "GET" });
}

// -----------------------------
// System Users
// -----------------------------
export function getAdminMe() {
  return adminApiRequest("/admin/me", { method: "GET" });
}

export function getAdminSystemUsers({ page, limit, sort, order, q, roleId, status } = {}) {
  const params = new URLSearchParams();

  if (page !== undefined && page !== null && String(page).trim()) params.set("page", String(page).trim());
  if (limit !== undefined && limit !== null && String(limit).trim()) params.set("limit", String(limit).trim());
  if (typeof sort === "string" && sort.trim()) params.set("sort", sort.trim());
  if (typeof order === "string" && order.trim()) params.set("order", order.trim());
  if (typeof q === "string" && q.trim()) params.set("q", q.trim());
  if (typeof roleId === "string" && roleId.trim()) params.set("roleId", roleId.trim());
  if (typeof status === "string" && status.trim()) params.set("status", status.trim());

  const query = params.toString();
  const endpoint = query ? `/admin/system-users?${query}` : "/admin/system-users";

  return adminApiRequest(endpoint, { method: "GET" });
}

export function getAdminSystemUserById(userId) {
  return adminApiRequest(`/admin/system-users/${userId}`, { method: "GET" });
}

export function createAdminSystemUser(payload) {
  return adminApiRequest("/admin/system-users", { method: "POST", body: JSON.stringify(payload) });
}

export function updateAdminSystemUser(userId, payload) {
  return adminApiRequest(`/admin/system-users/${userId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function activateAdminSystemUser(userId) {
  return adminApiRequest(`/admin/system-users/${userId}/activate`, { method: "POST" });
}

export function deactivateAdminSystemUser(userId) {
  return adminApiRequest(`/admin/system-users/${userId}/deactivate`, { method: "POST" });
}

export function resetAdminSystemUserTwoFactor(userId) {
  return adminApiRequest(`/admin/system-users/${userId}/reset-two-factor`, { method: "POST" });
}

export function resetAdminSystemUserPassword(userId, newPassword) {
  return adminApiRequest(`/admin/system-users/${userId}/reset-password`, {
    method: "POST",
    body: JSON.stringify({ newPassword }),
  });
}

// -----------------------------
// Reporting dashboard
// -----------------------------
// Every report endpoint takes the same filter object, so the whole dashboard narrows
// consistently. Empty values are dropped so the backend falls back to its defaults.
export function buildReportQuery(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const v = String(value).trim();
    if (v) params.set(key, v);
  });
  return params.toString();
}

function reportRequest(path, filters) {
  const query = buildReportQuery(filters);
  return adminApiRequest(query ? `${path}?${query}` : path, { method: "GET" });
}

export function getAdminFinanceAnalytics(filters) {
  return reportRequest("/admin/reports/analytics", filters);
}

export function getAdminReportSummary(filters) {
  return reportRequest("/admin/reports/summary", filters);
}

export function getAdminReportCampaigns(filters) {
  return reportRequest("/admin/reports/campaigns", filters);
}

export function getAdminReportFunds(filters) {
  return reportRequest("/admin/reports/funds", filters);
}

export function getAdminReportTransactions(filters) {
  return reportRequest("/admin/reports/transactions", filters);
}

export function getAdminReportAttribution(filters) {
  return reportRequest("/admin/reports/attribution", filters);
}

export function getAdminReportFilterOptions() {
  return adminApiRequest("/admin/reports/filter-options", { method: "GET" });
}

/**
 * Campaign details report: summary, trend, funds × designations, add-ons, forms and donors —
 * aggregated across every form of the campaign.
 */
export function getAdminCampaignReport(campaignId) {
  return adminApiRequest(`/admin/campaigns/${campaignId}/report`, { method: "GET" });
}

// -----------------------------
// Roles & Permissions
// -----------------------------
export function getAdminRoles() {
  return adminApiRequest("/admin/roles", { method: "GET" });
}

export function getAdminPermissions() {
  return adminApiRequest("/admin/roles/permissions", { method: "GET" });
}

export function createAdminRole(payload) {
  return adminApiRequest("/admin/roles", { method: "POST", body: JSON.stringify(payload) });
}

export function updateAdminRole(roleId, payload) {
  return adminApiRequest(`/admin/roles/${roleId}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function deleteAdminRole(roleId) {
  return adminApiRequest(`/admin/roles/${roleId}`, { method: "DELETE" });
}
