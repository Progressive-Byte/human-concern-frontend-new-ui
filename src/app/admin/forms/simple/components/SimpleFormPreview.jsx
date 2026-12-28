"use client";

import { useState } from "react";
import { ChevronDown, CreditCard, ShieldCheck, X } from "lucide-react";
import SimpleFormPreviewDetails from "./SimpleFormPreviewDetails";
import { PreviewFeeSlider, PreviewPaymentStep } from "./SimpleFormPreviewPayment";
import {
  addOnPrice,
  clamp,
  idOf,
  money,
  money2,
  normalizePresets,
  noteKey,
  symbolFor,
  toAmount,
} from "./simplePreviewUtils";

export default function SimpleFormPreview({
  displayName = "",
  currencies = ["USD"],
  currencyRates = {},
  presets = [],
  monthlyPresets = [],
  defaultAmount = "",
  defaultMonthlyAmount = "",
  allowRecurring = false,
  feePercent = "",
  feeMinPercent = "",
  feeMaxPercent = "",
  purposes = [],
  marketingConsentMode = "checked",
  marketingConsentText = "Yes, send me updates about this campaign and future appeals.",
  addOns = [],
  customNotes = [],
}) {
  const [step, setStep] = useState("form");
  const [currencyChoice, setCurrencyChoice] = useState("");
  const [isMonthlyState, setIsMonthlyState] = useState(false);
  const [pickedBase, setPickedBase] = useState(null);
  const [isCustom, setIsCustom] = useState(false);
  const [customAmount, setCustomAmount] = useState("");
  const [feeChoice, setFeeChoice] = useState(null);
  const [chosenAddOns, setChosenAddOns] = useState([]);
  const [chosenPurposes, setChosenPurposes] = useState([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [isOrganization, setIsOrganization] = useState(false);
  const [organization, setOrganization] = useState("");
  const [consentChoice, setConsentChoice] = useState(null);
  const [noteValues, setNoteValues] = useState({});
  const [errors, setErrors] = useState({});
  const [method, setMethod] = useState(null);
  const [payNotice, setPayNotice] = useState("");

  const countryList = Array.isArray(currencies) && currencies.length ? currencies : ["USD"];
  const activeCurrency = countryList.includes(currencyChoice) ? currencyChoice : countryList[0];
  const baseCurrency = countryList[0];
  const symbol = symbolFor(activeCurrency);

  const showMonthly = Boolean(allowRecurring);
  const isMonthly = showMonthly && isMonthlyState;

  const oneTimeList = normalizePresets(presets);
  const monthlyList = normalizePresets(monthlyPresets);
  const baseList = isMonthly && monthlyList.length > 0 ? monthlyList : oneTimeList;

  const feeMinRaw = String(feeMinPercent ?? "").trim();
  const feeMaxRaw = String(feeMaxPercent ?? "").trim();
  const feeDefaultRaw = String(feePercent ?? "").trim();
  const feeConfigured = feeMinRaw !== "" || feeMaxRaw !== "" || feeDefaultRaw !== "";
  const feeMin = feeMinRaw === "" ? 0 : clamp(Number(feeMinRaw) || 0, 0, 100);
  const feeMax = Math.max(feeMin + 1, feeMaxRaw === "" ? 20 : clamp(Number(feeMaxRaw) || 0, 0, 100));
  const feeStart = feeDefaultRaw === "" ? feeMin : clamp(Number(feeDefaultRaw) || 0, feeMin, feeMax);
  const feePct = feeChoice === null ? feeStart : clamp(feeChoice, feeMin, feeMax);

  const preferredBase = isMonthly ? toAmount(defaultMonthlyAmount) : toAmount(defaultAmount);
  const defaultPreset =
    (preferredBase > 0
      ? baseList.find((row) => row.amount === preferredBase || row.amount === Math.round(preferredBase))
      : null) ?? baseList[0] ?? null;
  const activePickedBase =
    pickedBase !== null && baseList.some((row) => row.amount === pickedBase)
      ? pickedBase
      : defaultPreset?.amount ?? null;

  const customValue = Number(customAmount) || 0;
  const value = isCustom ? customValue : activePickedBase ?? 0;

  function convert(baseAmount, target = activeCurrency) {
    if (!target || target === baseCurrency) return baseAmount;
    const baseRate = Number(currencyRates[baseCurrency]) || 1;
    const targetRate = Number(currencyRates[target]);
    if (!Number.isFinite(targetRate) || targetRate <= 0) return baseAmount;
    return Math.round(baseAmount * (targetRate / baseRate));
  }

  const extra = Math.round(value * feePct) / 100;

  const addOnList = Array.isArray(addOns) ? addOns : [];
  const chosenAddOnDetails = addOnList
    .filter((addOn) => chosenAddOns.includes(idOf(addOn)))
    .map((addOn) => ({ id: idOf(addOn), name: addOn.addonName || addOn.name || "Add-on", amount: addOnPrice(addOn) }));
  const addOnTotal = chosenAddOnDetails.reduce((sum, addOn) => sum + addOn.amount, 0);

  const purposeList = Array.isArray(purposes) ? purposes : [];
  const chosenPurposeDetails = purposeList.filter((purpose) => chosenPurposes.includes(idOf(purpose)));

  const consentMode = String(marketingConsentMode || "checked");
  const showConsent = consentMode !== "hidden";
  const defaultConsent = consentMode !== "unchecked";
  const marketingConsent =
    consentChoice?.mode === consentMode ? consentChoice.value : defaultConsent;

  const noteList = Array.isArray(customNotes) ? customNotes : [];
  const total = value + extra + addOnTotal;
  const totalLabel = money2(total, symbol);
  const payLabel = isMonthly ? `Donate ${totalLabel}/Month` : `Donate ${totalLabel}`;
  const fullName = [firstName, lastName].map((part) => part.trim()).filter(Boolean).join(" ");
  const headers = displayName.trim() || "Donation Form";

  function clearError(key) {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: "" } : prev));
  }

  function pickCadence(monthly) {
    setIsMonthlyState(monthly);
    setPickedBase(null);
    setIsCustom(false);
    setCustomAmount("");
    clearError("amount");
  }

  function pickPreset(baseAmount) {
    setPickedBase(baseAmount);
    setIsCustom(false);
    setCustomAmount("");
    clearError("amount");
  }

  function openCard() {
    const next = {};
    if (!(value > 0)) next.amount = "Choose or enter an amount to continue.";
    if (!firstName.trim() || !lastName.trim()) next.name = "Enter your first and last name to continue.";
    if (!email.trim()) next.email = "Enter your email to continue.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid email address.";
    if (purposeList.length > 0 && chosenPurposes.length === 0) {
      next.purpose = "Choose at least one purpose to continue.";
    }

    const noteErrors = {};
    noteList.forEach((note, index) => {
      if (!note.required) return;
      const key = noteKey(note, index);
      const answer = noteValues[key];
      const empty = note.type === "checkbox" ? answer !== true : String(answer ?? "").trim() === "";
      if (empty) noteErrors[key] = "This is required.";
    });
    if (Object.keys(noteErrors).length) next.notes = noteErrors;

    setErrors(next);
    if (
      next.amount ||
      next.name ||
      next.email ||
      next.purpose ||
      (next.notes && Object.keys(next.notes).length)
    ) {
      return;
    }

    setStep("payment");
    setMethod(null);
    setPayNotice("");
  }

  function resetPreview() {
    setStep("form");
    setErrors({});
    setMethod(null);
    setPayNotice("");
  }

  return (
    <div className="mx-auto flex w-full max-w-[26rem] flex-col overflow-hidden rounded-2xl border border-[#eeeeee] bg-white shadow-[0_2px_4px_rgb(10_10_10_/_0.05),0_18px_44px_rgb(10_10_10_/_0.1)]">
      <div className="flex shrink-0 items-center justify-between px-4 py-2.5">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#eef1f9] px-3 py-1.5 text-[0.8125rem] text-[#0a0a0a]">
          <ShieldCheck className="size-4" aria-hidden="true" />
          Preview — not live
        </span>
        <button
          type="button"
          aria-label="Close preview"
          onClick={resetPreview}
          className="grid size-9 place-items-center rounded-full text-[#0a0a0a] transition-colors hover:bg-[#f3f3f3]"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-6 pb-6 pt-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[1.25rem] font-semibold text-[#0a0a0a]">
            {step === "payment" ? "Payment details" : headers}
          </h2>
          {step === "form" && countryList.length > 1 ? (
            <div className="relative shrink-0">
              <select
                value={activeCurrency}
                aria-label="Currency"
                onChange={(event) => setCurrencyChoice(event.target.value)}
                className="h-8 cursor-pointer appearance-none rounded-lg border border-[#d9d9d9] bg-white pl-3 pr-8 text-[0.75rem] font-semibold text-[#0a0a0a] shadow-[0_1px_2px_rgba(10,10,10,0.04)] outline-none transition-colors hover:border-[#bdbdbd] focus:border-[#e32226]"
              >
                {countryList.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#6B7280]"
                aria-hidden="true"
              />
            </div>
          ) : null}
        </div>

        {step === "payment" ? (
          <PreviewPaymentStep
            headers={headers}
            fullName={fullName}
            organization={isOrganization ? organization.trim() : ""}
            value={value}
            extra={extra}
            feePct={feePct}
            addOnTotal={addOnTotal}
            chosenPurposeDetails={chosenPurposeDetails}
            isMonthly={isMonthly}
            totalLabel={totalLabel}
            symbol={symbol}
            payLabel={payLabel}
            method={method}
            setMethod={setMethod}
            payNotice={payNotice}
            onPay={() => setPayNotice("This is a preview. No payment was taken.")}
            onBack={() => setStep("form")}
          />
        ) : (
          <>
            {showMonthly ? (
              <div className="relative mt-4 flex rounded-full bg-[#f3f3f3] p-1">
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#e32226] transition-transform duration-200 ${
                    isMonthly ? "translate-x-full" : "translate-x-0"
                  }`}
                />
                {[
                  { label: "One-time", monthly: false },
                  { label: "Monthly", monthly: true },
                ].map((option) => {
                  const selected = isMonthly === option.monthly;
                  return (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => pickCadence(option.monthly)}
                      aria-pressed={selected}
                      className={`relative z-10 flex min-h-9 flex-1 items-center justify-center rounded-full px-4 text-[0.875rem] font-semibold transition-colors ${
                        selected ? "text-white" : "text-[#383838] hover:text-[#0a0a0a]"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="mt-4 flex flex-col gap-2">
              {baseList.map((preset) => {
                const selected = !isCustom && activePickedBase === preset.amount;
                const shownAmount = convert(preset.amount);
                return (
                  <button
                    key={`${preset.amount}-${preset.description}`}
                    type="button"
                    onClick={() => pickPreset(preset.amount)}
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-lg border p-1.5 text-left transition-colors ${
                      selected ? "border-[#e32226]" : "border-[#dddddd] hover:border-[#e32226]/40"
                    }`}
                  >
                    <span
                      className={`grid min-w-[3.75rem] shrink-0 place-items-center rounded-md px-1.5 py-[10.25px] text-[0.9375rem] font-semibold ${
                        selected ? "bg-[#e32226] text-white" : "bg-[#f3f3f3] text-[#0a0a0a]"
                      }`}
                    >
                      {money(shownAmount, symbol)}
                    </span>
                    {preset.description ? (
                      <span className="text-[0.875rem] leading-snug text-[#383838]">{preset.description}</span>
                    ) : null}
                  </button>
                );
              })}

              <label
                className={`flex w-full items-center gap-3 rounded-lg border p-1.5 transition-colors focus-within:border-[#e32226] ${
                  isCustom ? "border-[#e32226]" : "border-[#dddddd]"
                }`}
              >
                <span
                  className={`grid min-w-[3.75rem] shrink-0 place-items-center rounded-md px-1.5 py-[10.25px] text-[0.9375rem] font-semibold ${
                    isCustom ? "bg-[#e32226] text-white" : "bg-[#f3f3f3] text-[#0a0a0a]"
                  }`}
                >
                  {symbol}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={isCustom ? customAmount : ""}
                  onFocus={() => {
                    if (!isCustom) {
                      setIsCustom(true);
                      setPickedBase(null);
                      setCustomAmount("");
                      clearError("amount");
                    }
                  }}
                  onChange={(event) => {
                    setIsCustom(true);
                    setCustomAmount(event.target.value.replace(/[^0-9.]/g, ""));
                    clearError("amount");
                  }}
                  placeholder="Enter a custom amount"
                  aria-label={`Custom donation amount in ${symbol}`}
                  className="min-h-0 w-full rounded-md bg-transparent text-[0.9375rem] text-[#0a0a0a] outline-none placeholder:text-[#8a8a8a]"
                />
              </label>
            </div>

            {errors.amount ? (
              <p role="alert" className="mt-2 text-[0.8125rem] text-[#e32226]">
                {errors.amount}
              </p>
            ) : null}

            {feeConfigured && value > 0 ? (
              <PreviewFeeSlider
                value={feePct}
                min={feeMin}
                max={feeMax}
                extra={extra}
                symbol={symbol}
                onChange={(next) => setFeeChoice(next)}
              />
            ) : null}

            <div className="mt-5 border-t border-[#eeeeee]" />

            <SimpleFormPreviewDetails
              addOnList={addOnList}
              chosenAddOns={chosenAddOns}
              setChosenAddOns={setChosenAddOns}
              symbol={symbol}
              purposeList={purposeList}
              chosenPurposes={chosenPurposes}
              setChosenPurposes={setChosenPurposes}
              errors={errors}
              clearError={clearError}
              firstName={firstName}
              setFirstName={setFirstName}
              lastName={lastName}
              setLastName={setLastName}
              email={email}
              setEmail={setEmail}
              showConsent={showConsent}
              marketingConsent={marketingConsent}
              consentMode={consentMode}
              consentText={String(marketingConsentText || "").trim() || "Yes, send me updates about this campaign and future appeals."}
              setConsentChoice={setConsentChoice}
              isOrganization={isOrganization}
              setIsOrganization={setIsOrganization}
              organization={organization}
              setOrganization={setOrganization}
              noteList={noteList}
              noteValues={noteValues}
              setNoteValues={setNoteValues}
            />

            {value > 0 ? (
              <p className="mt-6 text-[0.8125rem] text-[#383838]">
                Total amount: <span className="font-semibold text-[#0a0a0a]">{totalLabel}</span>
              </p>
            ) : null}

            <div className="mt-3">
              <button
                type="button"
                onClick={openCard}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-[#e32226] bg-white px-2 text-[0.875rem] font-semibold text-[#e32226] transition-colors hover:bg-[#fff1f1]"
              >
                <CreditCard className="size-4" aria-hidden="true" />
                Continue to payment
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
