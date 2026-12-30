"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { UI_MESSAGES } from "@/i18n/messages";
import {
  ASSET_KEYS,
  DEFAULT_PRICES,
  NISAB_GRAMS,
  PRICES_DATE,
  calculateZakat,
  formatMoney,
  getNisab,
} from "@/utils/zakat";
import AmountField from "./AmountField";
import ZakatCampaigns from "./ZakatCampaigns";

const METALS = ["silver", "gold"];
const CARD = "rounded-3xl border border-[#EBEBEB] bg-white p-6 sm:p-8";
const CARD_TITLE = "m-0 text-[20px] font-bold text-[#383838]";

const ZakatCalculator = () => {
  const { t } = useLanguage();
  const text = (key) => t(`zakat.${key}`, UI_MESSAGES[`zakat.${key}`]);

  const [values, setValues] = useState({});
  const [prices, setPrices] = useState(DEFAULT_PRICES);
  const [metal, setMetal] = useState("silver");

  const result = calculateZakat({ values, prices, metal });
  const setValue = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  let status = text("reached");
  if (result.nisab === 0) status = text("priceMissing");
  else if (result.assets === 0) status = text("start");
  else if (!result.reachesNisab) status = text("notReached");

  const rows = [
    [text("totalAssets"), result.assets],
    [text("totalDebts"), result.debts],
    [text("netWealth"), result.net],
    [text("nisab"), result.nisab],
  ];

  return (
    <main className="min-h-[70vh] bg-[#F6F6F6] px-4 sm:px-6 lg:px-8 pt-[140px] pb-16 sm:pb-20">
      <div className="mx-auto w-full max-w-[1100px]">
        <h1 className="m-0 text-[28px] sm:text-[36px] font-bold text-[#383838]">{text("title")}</h1>
        <p className="mt-3 mb-0 text-[15px] leading-relaxed text-[#737373]">{text("intro")}</p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="grid gap-6">
            <section className={CARD}>
              <h2 className={CARD_TITLE}>{text("assetsTitle")}</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {ASSET_KEYS.map((key) => (
                  <AmountField
                    key={key}
                    label={text(`field.${key}`)}
                    value={values[key] ?? ""}
                    onChange={(value) => setValue(key, value)}
                  />
                ))}
              </div>
            </section>

            <section className={CARD}>
              <h2 className={CARD_TITLE}>{text("debtsTitle")}</h2>
              <div className="mt-5">
                <AmountField
                  label={text("field.debts")}
                  value={values.debts ?? ""}
                  onChange={(value) => setValue("debts", value)}
                />
              </div>
            </section>

            <section className={CARD}>
              <h2 className={CARD_TITLE}>{text("nisabTitle")}</h2>
              <p className="mt-2 mb-0 text-[14px] leading-relaxed text-[#737373]">{text("nisabHelp")}</p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {METALS.map((key) => (
                  <div key={key}>
                    <button
                      type="button"
                      aria-pressed={metal === key}
                      onClick={() => setMetal(key)}
                      className={`mb-4 w-full cursor-pointer rounded-2xl border-2 px-4 py-3 text-left transition-colors ${
                        metal === key ? "border-[#055A46] bg-[#055A46]/5" : "border-[#EBEBEB] bg-white"
                      }`}
                    >
                      <span className="block text-[14px] font-semibold text-[#383838]">
                        {text(`nisab.${key}`)} ({NISAB_GRAMS[key]}g)
                      </span>
                      <span className="mt-1 block text-[18px] font-bold text-[#055A46]">
                        {formatMoney(getNisab(key, prices))}
                      </span>
                    </button>
                    <AmountField
                      label={text(`price.${key}`)}
                      value={prices[key]}
                      onChange={(value) => setPrices((prev) => ({ ...prev, [key]: value }))}
                    />
                  </div>
                ))}
              </div>

              <p className="mt-4 mb-0 text-[13px] text-[#737373]">
                {text("pricesNote").replace("{date}", PRICES_DATE)}
              </p>
            </section>
          </div>

          <aside className={`${CARD} lg:sticky lg:top-[120px]`}>
            <dl className="m-0 grid gap-3">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 text-[14px]">
                  <dt className="text-[#737373]">{label}</dt>
                  <dd className="m-0 font-semibold text-[#383838]">{formatMoney(value)}</dd>
                </div>
              ))}
            </dl>

            <div aria-live="polite" className="mt-5 border-t border-[#EBEBEB] pt-5">
              <p className="m-0 text-[14px] font-semibold text-[#383838]">{text("due")}</p>
              <p className="mt-1 mb-0 break-words text-[34px] font-bold text-[#055A46]">
                {formatMoney(result.due)}
              </p>
              <p className="mt-2 mb-0 text-[14px] leading-relaxed text-[#737373]">{status}</p>
            </div>

            <p className="mt-5 mb-0 text-[12px] leading-relaxed text-[#737373]">{text("disclaimer")}</p>
          </aside>
        </div>

        {result.due > 0 ? <ZakatCampaigns amount={result.due} text={text} /> : null}
      </div>
    </main>
  );
};

export default ZakatCalculator;
