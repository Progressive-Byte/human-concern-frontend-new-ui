"use client";

import { createContext, useContext } from "react";

const WizardFormStatusContext = createContext("");

const LOCKED_STATUSES = new Set(["published", "archived"]);

export function isFormLockedStatus(status) {
  return LOCKED_STATUSES.has(String(status || "").trim().toLowerCase());
}

export function useWizardFormStatus() {
  return useContext(WizardFormStatusContext);
}

export function WizardFormStatusProvider({ value = "", children }) {
  return (
    <WizardFormStatusContext.Provider value={value}>
      {children}
    </WizardFormStatusContext.Provider>
  );
}
