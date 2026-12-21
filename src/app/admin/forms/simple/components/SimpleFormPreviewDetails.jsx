"use client";

import { addOnPrice, cardField, idOf, money, noteKey } from "./simplePreviewUtils";

export default function SimpleFormPreviewDetails({
  addOnList,
  chosenAddOns,
  setChosenAddOns,
  symbol,
  purposeList,
  chosenPurposes,
  setChosenPurposes,
  errors,
  clearError,
  firstName,
  setFirstName,
  lastName,
  setLastName,
  email,
  setEmail,
  showConsent,
  marketingConsent,
  consentMode,
  consentText = "Yes, send me updates about this campaign and future appeals.",
  setConsentChoice,
  isOrganization,
  setIsOrganization,
  organization,
  setOrganization,
  noteList,
  noteValues,
  setNoteValues,
}) {
  return (
    <>
      {addOnList.length > 0 ? (
        <>
          <p className="mt-5 text-[0.8125rem] text-[#0a0a0a]">Add-ons</p>
          <div className="mt-2.5 flex flex-col gap-2">
            {addOnList.map((addOn) => {
              const id = idOf(addOn);
              const selected = chosenAddOns.includes(id);
              return (
                <label
                  key={id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition-colors ${
                    selected ? "border-[#e32226]" : "border-[#dddddd]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() =>
                      setChosenAddOns((prev) =>
                        prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
                      )
                    }
                    className="mt-1 size-4 shrink-0 accent-[#e32226]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-[0.875rem] font-medium text-[#0a0a0a]">
                        {addOn.iconEmoji ? `${addOn.iconEmoji} ` : ""}
                        {addOn.addonName || addOn.name || "Add-on"}
                      </span>
                      <span className="shrink-0 text-[0.8125rem] font-semibold text-[#e32226]">
                        {money(addOnPrice(addOn), symbol)}
                      </span>
                    </span>
                    {addOn.shortDescription ? (
                      <span className="mt-0.5 block text-[0.75rem] text-[#383838]">
                        {addOn.shortDescription}
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })}
          </div>
          <div className="mt-5 border-t border-[#eeeeee]" />
        </>
      ) : null}

      {purposeList.length > 0 ? (
        <>
          <p className="mt-5 text-[0.8125rem] text-[#0a0a0a]">Choose Donation Purpose</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {purposeList.map((purpose) => {
              const id = idOf(purpose);
              const selected = chosenPurposes.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setChosenPurposes((prev) =>
                      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]
                    );
                    clearError("purpose");
                  }}
                  aria-pressed={selected}
                  className={`min-h-9 rounded-full border px-4 text-[0.8125rem] font-medium transition-colors ${
                    selected
                      ? "border-[#e32226] text-[#e32226]"
                      : "border-[#dddddd] text-[#383838] hover:border-[#e32226]/40 hover:text-[#e32226]"
                  }`}
                >
                  {purpose.iconEmoji ? `${purpose.iconEmoji} ` : ""}
                  {purpose.name || "Purpose"}
                </button>
              );
            })}
          </div>
          {errors.purpose ? (
            <p role="alert" className="mt-2 text-[0.8125rem] text-[#e32226]">
              {errors.purpose}
            </p>
          ) : null}
          <div className="mt-5 border-t border-[#eeeeee]" />
        </>
      ) : null}

      <p className="mt-5 text-[0.8125rem] text-[#0a0a0a]">Your details</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <input
          aria-label="First name"
          value={firstName}
          onChange={(event) => {
            setFirstName(event.target.value);
            clearError("name");
          }}
          placeholder="First name"
          className={`${cardField} ${errors.name && !firstName.trim() ? "border-[#e32226]" : ""}`}
        />
        <input
          aria-label="Last name"
          value={lastName}
          onChange={(event) => {
            setLastName(event.target.value);
            clearError("name");
          }}
          placeholder="Last name"
          className={`${cardField} ${errors.name && !lastName.trim() ? "border-[#e32226]" : ""}`}
        />
      </div>
      {errors.name ? (
        <p role="alert" className="mt-1 text-[0.8125rem] text-[#e32226]">
          {errors.name}
        </p>
      ) : null}

      <input
        type="email"
        aria-label="Your email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          clearError("email");
        }}
        placeholder="Enter your email"
        className={`${cardField} mt-2 ${errors.email ? "border-[#e32226]" : ""}`}
      />
      {errors.email ? (
        <p role="alert" className="mt-1 text-[0.8125rem] text-[#e32226]">
          {errors.email}
        </p>
      ) : null}

      {showConsent ? (
        <label className="mt-4 flex cursor-pointer items-start gap-3 text-[0.8125rem] text-[#383838]">
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(event) =>
              setConsentChoice({ mode: consentMode, value: event.target.checked })
            }
            className="mt-0.5 size-4 shrink-0 accent-[#e32226]"
          />
          <span className="leading-snug">
            {consentText}
          </span>
        </label>
      ) : null}

      <label className="mt-4 flex cursor-pointer items-center gap-3 text-[0.8125rem] text-[#383838]">
        <input
          type="checkbox"
          checked={isOrganization}
          onChange={(event) => setIsOrganization(event.target.checked)}
          className="size-4 shrink-0 accent-[#e32226]"
        />
        Donating as an Organization
      </label>
      {isOrganization ? (
        <input
          aria-label="Organization"
          value={organization}
          onChange={(event) => setOrganization(event.target.value)}
          placeholder="Organization"
          className={`${cardField} mt-2`}
        />
      ) : null}

      {noteList.length > 0 ? (
        <>
          <div className="mt-5 border-t border-[#eeeeee]" />
          <p className="mt-5 text-[0.8125rem] text-[#0a0a0a]">Additional details</p>
          <div className="mt-2.5 flex flex-col gap-4">
            {noteList.map((note, index) => {
              const key = noteKey(note, index);
              const valueForKey = noteValues[key];
              const error = errors.notes?.[key] || "";
              const type = note.type || "input";
              return (
                <div key={key}>
                  <label className="text-[0.75rem] text-[#383838]">
                    {note.label || `Question ${index + 1}`}
                    {note.required ? <span className="text-[#e32226]"> *</span> : null}
                  </label>
                  {type === "input" ? (
                    <input
                      value={String(valueForKey ?? "")}
                      onChange={(event) => {
                        setNoteValues((prev) => ({ ...prev, [key]: event.target.value }));
                        clearError("notes");
                      }}
                      placeholder={note.placeholder || ""}
                      className={`${cardField} mt-1 ${error ? "border-[#e32226]" : ""}`}
                    />
                  ) : type === "textarea" ? (
                    <textarea
                      rows={3}
                      value={String(valueForKey ?? "")}
                      onChange={(event) => {
                        setNoteValues((prev) => ({ ...prev, [key]: event.target.value }));
                        clearError("notes");
                      }}
                      placeholder={note.placeholder || ""}
                      className={`${cardField} mt-1 resize-none ${error ? "border-[#e32226]" : ""}`}
                    />
                  ) : type === "select" ? (
                    <select
                      value={String(valueForKey ?? "")}
                      onChange={(event) => {
                        setNoteValues((prev) => ({ ...prev, [key]: event.target.value }));
                        clearError("notes");
                      }}
                      className={`${cardField} mt-1 cursor-pointer ${error ? "border-[#e32226]" : ""}`}
                    >
                      <option value="">Select an option</option>
                      {(note.options || []).map((option, optionIndex) => (
                        <option key={option.id || option.value || optionIndex} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : type === "radio" ? (
                    <div className="mt-1 flex flex-col gap-2">
                      {(note.options || []).map((option, optionIndex) => (
                        <label
                          key={option.id || option.value || optionIndex}
                          className="flex cursor-pointer items-center gap-2 text-[0.8125rem] text-[#383838]"
                        >
                          <input
                            type="radio"
                            name={`preview-note-${key}`}
                            checked={valueForKey === option.value}
                            onChange={() => {
                              setNoteValues((prev) => ({ ...prev, [key]: option.value }));
                              clearError("notes");
                            }}
                            className="size-4 shrink-0 accent-[#e32226]"
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <label className="mt-1 flex cursor-pointer items-center gap-2 text-[0.8125rem] text-[#383838]">
                      <input
                        type="checkbox"
                        checked={valueForKey === true}
                        onChange={(event) => {
                          setNoteValues((prev) => ({ ...prev, [key]: event.target.checked }));
                          clearError("notes");
                        }}
                        className="size-4 shrink-0 accent-[#e32226]"
                      />
                      Yes
                    </label>
                  )}
                  {note.helpText ? (
                    <span className="mt-1 block text-[0.6875rem] text-[#383838]">{note.helpText}</span>
                  ) : null}
                  {error ? (
                    <span role="alert" className="mt-1 block text-[0.75rem] text-[#e32226]">
                      {error}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </>
  );
}
