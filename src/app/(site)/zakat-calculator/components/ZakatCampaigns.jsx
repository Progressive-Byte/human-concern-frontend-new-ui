"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/services/api";
import { readUtmFromSearch, saveFirstTouch } from "@/utils/utm";
import { ZAKAT_CURRENCY, formatMoney } from "@/utils/zakat";

/* The API returns at most 50 campaigns per page. */
const PAGE_LIMIT = 50;

async function loadZakatCampaigns() {
  const items = [];
  let pages = 1;
  for (let page = 1; page <= pages; page += 1) {
    const res = await apiRequest(`campaigns?page=${page}&limit=${PAGE_LIMIT}`);
    items.push(...(res?.data?.items ?? []));
    pages = Math.ceil((res?.meta?.pagination?.total ?? 0) / PAGE_LIMIT);
  }
  // The amount is in USD, so only campaigns that take USD can receive it.
  return items.filter(
    (c) => c.zakatEligible && c.donationsOpen && (!c.currencies?.length || c.currencies.includes(ZAKAT_CURRENCY)),
  );
}

/* The form the admin chose for the calculator. Null shows the campaign list instead. */
async function loadZakatForm() {
  try {
    const settings = await apiRequest("settings/homepage", { cache: "no-store" });
    const slug = settings?.data?.homepage?.zakat?.formSlug;
    if (!slug) return null;
    const form = (await apiRequest(`campaigns/${encodeURIComponent(slug)}`))?.data;
    return form?.donationsOpen ? { slug } : null;
  } catch {
    return null;
  }
}

/* A campaign can mix causes, so the form opens with a Zakat eligible one selected. */
async function findZakatCause(slug) {
  try {
    const res = await apiRequest(`campaigns/${encodeURIComponent(slug)}`);
    return res?.data?.causes?.find((c) => c.zakatEligible)?.name ?? "";
  } catch {
    return "";
  }
}

const ZakatCampaigns = ({ amount, text }) => {
  const router = useRouter();
  const [zakatForm, setZakatForm] = useState(null);
  const [campaigns, setCampaigns] = useState(null);
  const [failed, setFailed] = useState(false);
  const [openingSlug, setOpeningSlug] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const form = await loadZakatForm();
      if (!alive) return;
      if (form) {
        setZakatForm(form);
        return;
      }
      try {
        const items = await loadZakatCampaigns();
        if (alive) setCampaigns(items);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handleDonate = async (slug) => {
    setOpeningSlug(slug);
    const cause = await findZakatCause(slug);

    // Start a new donation, so an older unfinished one cannot change the amount.
    sessionStorage.removeItem("hc_donation");
    sessionStorage.removeItem("hc_donation_done");
    sessionStorage.removeItem("hc_schedule_edit");

    const utm = readUtmFromSearch(window.location.search);
    if (Object.keys(utm).length) saveFirstTouch(utm);

    const params = new URLSearchParams({
      amount: String(amount),
      currency: ZAKAT_CURRENCY,
      ...(cause && { cause }),
      ...utm,
    });
    router.push(`/${slug}/1?${params}`);
  };

  const donateButton = (slug, className) => (
    <button
      type="button"
      disabled={Boolean(openingSlug)}
      onClick={() => handleDonate(slug)}
      className={`${className} cursor-pointer rounded-full border-none bg-[#EA3335] px-5 py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60`}
    >
      {openingSlug === slug ? text("opening") : text("donateAmount").replace("{amount}", () => formatMoney(amount))}
    </button>
  );

  if (zakatForm) {
    return (
      <section className="mt-10">
        <h2 className="mt-0 mb-5 text-[22px] font-bold text-[#383838]">{text("giveTitle")}</h2>
        {donateButton(zakatForm.slug, "w-full sm:w-auto sm:min-w-[260px]")}
      </section>
    );
  }

  let message = "";
  if (failed) message = text("campaignsFailed");
  else if (campaigns === null) message = text("campaignsLoading");
  else if (campaigns.length === 0) message = text("campaignsEmpty");

  return (
    <section className="mt-10">
      <h2 className="m-0 text-[22px] font-bold text-[#383838]">{text("giveTitle")}</h2>
      {message ? (
        <p className="mt-3 mb-0 text-[15px] text-[#737373]">{message}</p>
      ) : (
        <ul className="mt-5 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((c) => (
            <li key={c.id} className="flex flex-col rounded-3xl border border-[#EBEBEB] bg-white p-6">
              <h3 className="mt-0 mb-5 text-[17px] font-bold text-[#383838]">{c.name}</h3>
              {donateButton(c.slug, "mt-auto w-full")}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default ZakatCampaigns;
