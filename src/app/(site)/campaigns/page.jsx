"use client";

import { useEffect, useMemo, useState, useCallback, useRef, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import CampaignCard from "@/app/(site)/campaigns/components/CampaignCard";
import CustomDropdown from "@/components/common/CustomDropdown";
import Pagination from "@/components/common/Pagination";
import { FilterIcon, SearchIcon } from "@/components/common/SvgIcon";
import { useLanguage } from "@/context/LanguageContext";
import { apiBase } from "@/utils/constants";

const ALL_OPTION          = { label: "All", value: "" };
const PAGE_SIZE           = 10;
/* The API caps a campaigns page at 50; the filtered path pages through it. */
const FILTER_FETCH_LIMIT  = 50;

function buildAPIParams({ q, sort, page, limit }) {
  const p = new URLSearchParams();
  p.set("page",  String(page));
  p.set("limit", String(limit ?? PAGE_SIZE));
  if (q)    p.set("q",    q);
  if (sort) p.set("sort", sort);
  return p.toString();
}

function buildURLParams({ q, category, cause, sort, page }) {
  const p = new URLSearchParams();
  if (q)                    p.set("q",        q);
  if (category)             p.set("category", category);
  if (cause)                p.set("cause",    cause);
  if (sort !== "new_first") p.set("sort",     sort);
  if (page > 1)             p.set("page",     String(page));
  return p.toString();
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(Boolean(mq.matches));
    onChange();
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  return reduced;
}

const CampaignsPageInner = () => {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();
  const { t }        = useLanguage();

  const sortOptions = useMemo(
    () => [
      { label: t("campaigns.sort.newest", "Newest"), value: "new_first" },
      { label: t("campaigns.sort.oldest", "Oldest"), value: "old_first" },
      { label: t("campaigns.sort.aToZ", "A → Z"), value: "a_to_z" },
      { label: t("campaigns.sort.zToA", "Z → A"), value: "z_to_a" },
    ],
    [t],
  );

  const urlSearch   = searchParams.get("q")        ?? "";
  const urlCategory = searchParams.get("category") ?? "";
  const urlCause    = searchParams.get("cause")    ?? "";
  const urlSort     = searchParams.get("sort")     ?? "new_first";
  const parsedPage  = parseInt(searchParams.get("page") ?? "1", 10);
  const urlPage     = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [searchInput,    setSearchInput]    = useState(urlSearch);
  const [activeCategory, setActiveCategory] = useState(urlCategory);
  const [activeCause,    setActiveCause]    = useState(urlCause);
  const [sortBy,         setSortBy]         = useState(urlSort);
  const [currentPage,    setCurrentPage]    = useState(urlPage);

  const [campaigns,    setCampaigns]    = useState([]);
  const [totalPages,   setTotalPages]   = useState(1);
  const [totalItems,   setTotalItems]   = useState(0);
  const [loading,      setLoading]      = useState(true);
  const [categories,   setCategories]   = useState([ALL_OPTION]);
  const [causes,       setCauses]       = useState([ALL_OPTION]);
  const [filtersReady, setFiltersReady] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const spotlightRef = useRef(null);

  // key → name maps used for client-side campaign filtering
  const categoryMap = useRef({});  // { "education": "Education", ... }
  const causeMap    = useRef({});  // { "general-donation": "General Donation", ... }

  // Sync local state when URL changes (e.g. browser back/forward)
  useEffect(() => {
    setSearchInput(urlSearch);
    setActiveCategory(urlCategory);
    setActiveCause(urlCause);
    setSortBy(urlSort);
    setCurrentPage(urlPage);
  }, [urlSearch, urlCategory, urlCause, urlSort, urlPage]);

  // Load categories and causes in parallel; populate lookup maps for client-side filtering
  useEffect(() => {
    Promise.all([
      fetch(`${apiBase}categories`).then(r => r.json()),
      fetch(`${apiBase}causes`).then(r => r.json()),
    ]).then(([catData, causeData]) => {
      const catItems = catData?.data?.items ?? [];
      categoryMap.current = Object.fromEntries(catItems.map(c => [c.key, c.name]));
      setCategories([ALL_OPTION, ...catItems.map(c => ({ label: c.name, value: c.key }))]);

      const causeItems = causeData?.data?.items ?? [];
      causeMap.current = Object.fromEntries(causeItems.map(c => [c.slug, c.name]));
      setCauses([ALL_OPTION, ...causeItems.map(c => ({ label: c.name, value: c.slug }))]);

      setFiltersReady(true);
    });
  }, []);

  const updateURL = useCallback((filters) => {
    const qs = buildURLParams(filters);
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [router, pathname]);

  // Campaigns are fetched from the API without category/cause params (the API filter returns
  // empty because campaigns store category names as strings, not ID references). Filtering by
  // category/cause is applied client-side after fetching a large page.
  const fetchCampaigns = useCallback(async ({ q, category, cause, sort, page }) => {
    setLoading(true);
    try {
      const hasFilter = !!(category || cause);

      if (hasFilter) {
        /*
          The API filters by category/cause id, but this screen holds keys and slugs, so fetch the
          full listing and filter here. Pages are read at the API maximum (50) so nothing is
          skipped and the filtered page count is real.
        */
        const firstRes = await fetch(
          `${apiBase}campaigns?${buildAPIParams({ q, sort, page: 1, limit: FILTER_FETCH_LIMIT })}`,
        );
        const firstJson = await firstRes.json();
        let items = firstJson?.data?.items ?? [];

        const firstTotal = firstJson?.meta?.pagination?.total ?? items.length;
        const apiPages = Math.max(
          1,
          firstJson?.meta?.pagination?.pages ??
            Math.ceil(firstTotal / FILTER_FETCH_LIMIT),
        );

        for (let next = 2; next <= apiPages; next += 1) {
          const nextRes = await fetch(
            `${apiBase}campaigns?${buildAPIParams({ q, sort, page: next, limit: FILTER_FETCH_LIMIT })}`,
          );
          const nextJson = await nextRes.json();
          items = items.concat(nextJson?.data?.items ?? []);
        }

        // category key → match against campaign.categories (array of name strings)
        if (category && categoryMap.current[category]) {
          const catName = categoryMap.current[category];
          items = items.filter(c =>
            c.categories?.some(n => n.toLowerCase() === catName.toLowerCase())
          );
        }

        // cause slug → match against campaign.causeSlug / cause if present
        if (cause) {
          items = items.filter(c => c.causeSlug === cause || c.cause === cause);
        }

        const total = items.length;
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const safePage = Math.min(Math.max(1, Number(page) || 1), pages);
        const start = (safePage - 1) * PAGE_SIZE;

        setCampaigns(items.slice(start, start + PAGE_SIZE));
        setTotalItems(total);
        setTotalPages(pages);
        setCurrentPage(safePage);
      } else {
        const requestedPage = Math.max(1, Number(page) || 1);

        let res = await fetch(
          `${apiBase}campaigns?${buildAPIParams({ q, sort, page: requestedPage, limit: PAGE_SIZE })}`,
        );
        let json = await res.json();
        let pagination = json?.meta?.pagination;
        let pages = Math.max(1, pagination?.pages ?? Math.ceil((pagination?.total ?? 0) / PAGE_SIZE));
        let safePage = Math.min(requestedPage, pages);

        /* A stale ?page= past the end would show an empty grid; fetch the last real page instead. */
        if (safePage !== requestedPage) {
          res = await fetch(
            `${apiBase}campaigns?${buildAPIParams({ q, sort, page: safePage, limit: PAGE_SIZE })}`,
          );
          json = await res.json();
          pagination = json?.meta?.pagination;
          pages = Math.max(1, pagination?.pages ?? Math.ceil((pagination?.total ?? 0) / PAGE_SIZE));
          safePage = Math.min(safePage, pages);
        }

        setCampaigns(json?.data?.items ?? []);
        setTotalItems(pagination?.total ?? 0);
        setTotalPages(pages);
        setCurrentPage(safePage);
      }
    } catch (err) {
      console.error("Failed to fetch campaigns:", err);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [setCurrentPage]);

  // Wait for lookup maps before fetching when a category/cause filter is in the URL
  useEffect(() => {
    if ((urlCategory || urlCause) && !filtersReady) return;
    fetchCampaigns({ q: urlSearch, category: urlCategory, cause: urlCause, sort: urlSort, page: urlPage });
  }, [urlSearch, urlCategory, urlCause, urlSort, urlPage, fetchCampaigns, filtersReady]);

  // Debounced search — resets to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== urlSearch) {
        setCurrentPage(1);
        updateURL({ q: searchInput, category: activeCategory, cause: activeCause, sort: sortBy, page: 1 });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]); // eslint-disable-line react-hooks/exhaustive-deps

  const canSpotlight = useMemo(() => {
    if (reducedMotion) return false;
    if (typeof window === "undefined") return false;
    const finePointer = window.matchMedia?.("(pointer: fine)")?.matches ?? false;
    const hoverCapable = window.matchMedia?.("(hover: hover)")?.matches ?? false;
    return finePointer && hoverCapable;
  }, [reducedMotion]);

  useEffect(() => {
    if (!canSpotlight) return;
    const el = spotlightRef.current;
    if (!el) return;

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty("--hc-mx", `${Math.max(0, Math.min(100, x))}%`);
      el.style.setProperty("--hc-my", `${Math.max(0, Math.min(100, y))}%`);
      el.setAttribute("data-spotlight-active", "1");
    };

    const onLeave = () => {
      el.setAttribute("data-spotlight-active", "0");
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [canSpotlight]);

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setCurrentPage(1);
    updateURL({ q: searchInput, category, cause: activeCause, sort: sortBy, page: 1 });
  };

  const handleCauseChange = (cause) => {
    setActiveCause(cause);
    setCurrentPage(1);
    updateURL({ q: searchInput, category: activeCategory, cause, sort: sortBy, page: 1 });
  };

  const handleSortChange = (sort) => {
    setSortBy(sort);
    setCurrentPage(1);
    updateURL({ q: searchInput, category: activeCategory, cause: activeCause, sort, page: 1 });
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    updateURL({ q: searchInput, category: activeCategory, cause: activeCause, sort: sortBy, page });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearAll = () => {
    setSearchInput("");
    setActiveCategory("");
    setActiveCause("");
    setSortBy("new_first");
    setCurrentPage(1);
    router.replace(pathname);
  };

  const activeCategoryLabel = categories.find(c => c.value === activeCategory)?.label ?? "";
  const activeCauseLabel    = causes.find(c => c.value === activeCause)?.label ?? "";

  return (
    <main data-page="campaigns" className="bg-[#F6F6F6] min-h-screen hc-animate-fade-up">

      {/* Hero banner */}
      <div className="relative z-10 overflow-visible bg-[url('/images/bg/cta-bg.png')] bg-cover bg-center bg-no-repeat w-full">
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-70">
          <div className="absolute inset-0 hc-aurora" aria-hidden="true" />
        </div>
        <div className="max-w-[1611px] mx-auto pt-[140px] pb-[92px] px-4 sm:px-6">
          <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-bold text-white mb-1">
            {t("campaigns.title", "All Campaigns")}
          </h1>
          <p className="text-[13px] sm:text-sm text-white mb-6">
            {t("campaigns.subtitle", "Browse active campaigns and find funds you want to support")}
          </p>

          {/* Search + Filters + Sort */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 sm:gap-3">

            {/* Search input */}
            <div className="w-full md:flex-1 relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40">
                {SearchIcon}
              </span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t("campaigns.searchPlaceholder", "Search campaigns...")}
                className="w-full bg-[#FFFFFF40] rounded-full pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/80 outline-none focus:ring-1 focus:ring-white/30 transition-all hover:bg-[#FFFFFF4D] focus:shadow-[0_18px_40px_rgba(0,0,0,0.14)]"
              />
            </div>

            <div className="w-full md:w-auto">
              <CustomDropdown
                options={categories}
                value={activeCategory}
                onChange={handleCategoryChange}
                label={t("campaigns.categoryLabel", "CAMPAIGN CATEGORY")}
                icon={FilterIcon}
                showDot={!!activeCategory}
                maxHeight="260px"
                width="w-full md:w-64"
                className="hc-campaigns-filter"
              />
            </div>

            <div className="w-full md:w-auto">
              <CustomDropdown
                options={causes}
                value={activeCause}
                onChange={handleCauseChange}
                label={t("campaigns.causesLabel", "CAMPAIGN FUNDS")}
                icon={FilterIcon}
                showDot={!!activeCause}
                maxHeight="260px"
                width="w-full md:w-64"
                className="hc-campaigns-filter"
              />
            </div>

            {/* Sort */}
            <div className="w-full md:w-auto">
              <CustomDropdown
                options={sortOptions}
                value={sortBy}
                onChange={handleSortChange}
                label={t("campaigns.sortLabel", "SORT BY")}
                maxHeight="180px"
                width="w-full md:w-52"
                className="hc-campaigns-filter"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results area */}
      <div ref={spotlightRef} data-spotlight data-spotlight-active="0" className="relative z-0 max-w-[1611px] mx-auto px-4 sm:px-6 py-8">

        {/* Result count bar */}
        <div className="flex flex-wrap gap-2 items-start md:items-center justify-between mb-6">
          <p className="text-[13px] text-[#737373]">
            {t("campaigns.viewing", "Viewing {count} campaigns").replace("{count}", String(totalItems))}
            {activeCategoryLabel && activeCategoryLabel !== "All" && (
              <> in <span className="font-semibold text-[#EA3335]">{activeCategoryLabel}</span></>
            )}
            {activeCauseLabel && activeCauseLabel !== "All" && (
              <> · <span className="font-semibold text-[#EA3335]">{activeCauseLabel}</span></>
            )}
            {searchInput && (
              <> matching <span className="font-semibold text-[#383838]">&quot;{searchInput}&quot;</span></>
            )}
          </p>
        </div>

        {/* Campaign grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 my-10 lg:my-[57px] md:my-[30px]">
            {Array.from({ length: PAGE_SIZE }).map((_, i) => (
              <div key={i} className="bg-white rounded-3xl h-[520px] animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {campaigns.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 my-10 lg:my-[57px] md:my-[30px]">
                {campaigns.map((campaign) => (
                  <CampaignCard key={campaign.id} campaign={campaign} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <span className="text-5xl mb-4">🔍</span>
                <h3 className="text-lg font-semibold text-[#383838] mb-2">{t("campaigns.empty", "No campaigns found")}</h3>
                <p className="text-sm text-[#737373] max-w-xs">
                  {t("campaigns.emptyHint", "Try adjusting your search or filters to find what you're looking for.")}
                </p>
                <button
                  onClick={handleClearAll}
                  className="mt-5 px-5 py-2.5 bg-[#EA3335] text-white text-sm font-semibold rounded-full hover:bg-red-700 transition-colors cursor-pointer"
                >
                  {t("campaigns.clearFilters", "Clear All")}
                </button>
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex justify-center mt-12">
                <Pagination
                  current={currentPage}
                  total={totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
};

// ─── Page with Suspense boundary

const CampaignsPage = () => {
  return (
    <Suspense fallback={<div className="bg-[#F6F6F6] min-h-screen" />}>
      <CampaignsPageInner />
    </Suspense>
  );
};

export default CampaignsPage;
