"use client";

import { createContext, useContext, useMemo } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const api = useMemo(
    () => ({
      success: (message) => toast.success(message),
      error: (message) => toast.error(message),
      info: (message) => toast.info(message),
      remove: (id) => toast.dismiss(id),
    }),
    []
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Toaster theme="light" position="top-right" />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: () => undefined,
      error: () => undefined,
      info: () => undefined,
      remove: () => undefined,
    };
  }
  return ctx;
}
