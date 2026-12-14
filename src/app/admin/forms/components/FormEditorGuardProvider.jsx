"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import UnsavedChangesDialog from "./UnsavedChangesDialog";

const FormEditorGuardContext = createContext(null);

/**
 * Shared dirty-state + navigation guard for the form wizard. Steps remount on every step
 * change (navigation is URL-driven), so this state has to live above them.
 * Returns null outside the provider so steps can be rendered standalone.
 */
export function useFormEditorGuard() {
  return useContext(FormEditorGuardContext);
}

const FormEditorGuardProvider = ({ children }) => {
  const router = useRouter();

  const [isDirty, setIsDirty] = useState(false);
  const [saveState, setSaveState] = useState("idle"); // idle | dirty | saving | saved | error
  const [saveError, setSaveError] = useState("");
  const [dialog, setDialog] = useState({ open: false, go: null, saving: false, error: "" });

  const dirtyRef = useRef(false);
  const flushesRef = useRef(new Map());
  const validatorsRef = useRef(new Map());

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    setIsDirty(true);
    setSaveState((prev) => (prev === "saving" ? prev : "dirty"));
  }, []);

  const markClean = useCallback(() => {
    dirtyRef.current = false;
    setIsDirty(false);
    setSaveError("");
    setSaveState("saved");
  }, []);

  const markSaving = useCallback(() => setSaveState("saving"), []);
  const markError = useCallback((message) => {
    setSaveError(String(message || "We couldn’t save your changes. Please try again."));
    setSaveState("error");
  }, []);

  const registerFlush = useCallback((fn) => {
    const token = Symbol("flush");
    flushesRef.current.set(token, fn);
    return token;
  }, []);

  const clearFlush = useCallback((token) => {
    if (token) flushesRef.current.delete(token);
    else flushesRef.current.clear();
  }, []);

  const flushAll = useCallback(async () => {
    const results = [];
    for (const fn of flushesRef.current.values()) {
      results.push(await fn());
    }
    const failed = results.find((result) => result && result.ok === false);
    return failed ? { ok: false, error: failed.error } : { ok: true };
  }, []);

  const registerValidator = useCallback((fn) => {
    const token = Symbol("validator");
    validatorsRef.current.set(token, fn);
    return token;
  }, []);

  const clearValidator = useCallback((token) => {
    if (token) validatorsRef.current.delete(token);
    else validatorsRef.current.clear();
  }, []);

  /** Runs the registered step checks (e.g. "recurring needs a preset") before Next. */
  const validateAll = useCallback(async () => {
    for (const fn of validatorsRef.current.values()) {
      try {
        const result = await fn();
        if (result && result.ok === false) return result;
      } catch {
        // A validator must never break navigation.
      }
    }
    return { ok: true };
  }, []);

  /**
   * Run `go` immediately when clean; otherwise hold it until the admin chooses.
   */
  const confirmNavigation = useCallback((go) => {
    if (typeof go !== "function") return;
    if (!dirtyRef.current) {
      go();
      return;
    }
    setDialog({ open: true, go, saving: false, error: "" });
  }, []);

  // Tab close / refresh — the browser only allows its own generic prompt.
  useEffect(() => {
    function onBeforeUnload(event) {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  // In-app link navigation (sidebar, breadcrumbs, …). The App Router has no route blocker,
  // so intercept plain left-clicks on same-origin anchors while dirty and let the dialog
  // decide; everything else is left untouched.
  useEffect(() => {
    function onClickCapture(event) {
      if (!dirtyRef.current) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;

      let url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;

      event.preventDefault();
      confirmNavigation(() => router.push(`${url.pathname}${url.search}${url.hash}`));
    }

    document.addEventListener("click", onClickCapture, true);
    return () => document.removeEventListener("click", onClickCapture, true);
  }, [confirmNavigation, router]);

  function closeDialog() {
    setDialog({ open: false, go: null, saving: false, error: "" });
  }

  async function handleSave() {
    const go = dialog.go;
    setDialog((prev) => ({ ...prev, saving: true, error: "" }));

    try {
      const result = await flushAll();
      if (!result || result.ok !== true) {
        throw new Error((result && result.error) || "We couldn’t save your changes. Please try again.");
      }
      dirtyRef.current = false;
      setIsDirty(false);
      setDialog({ open: false, go: null, saving: false, error: "" });
      if (go) go();
    } catch (err) {
      setDialog((prev) => ({ ...prev, saving: false, error: err?.message || "We couldn’t save your changes. Please try again." }));
    }
  }

  function handleDiscard() {
    const go = dialog.go;
    dirtyRef.current = false;
    setIsDirty(false);
    setDialog({ open: false, go: null, saving: false, error: "" });
    if (go) go();
  }

  const value = useMemo(
    () => ({
      isDirty,
      saveState,
      saveError,
      markDirty,
      markClean,
      markSaving,
      markError,
      registerFlush,
      clearFlush,
      flushAll,
      registerValidator,
      clearValidator,
      validateAll,
      confirmNavigation,
    }),
    [isDirty, saveState, saveError, markDirty, markClean, markSaving, markError, registerFlush, clearFlush, flushAll, registerValidator, clearValidator, validateAll, confirmNavigation]
  );

  return (
    <FormEditorGuardContext.Provider value={value}>
      {children}
      <UnsavedChangesDialog
        open={dialog.open}
        saving={dialog.saving}
        error={dialog.error}
        onSave={handleSave}
        onDiscard={handleDiscard}
        onCancel={closeDialog}
      />
    </FormEditorGuardContext.Provider>
  );
};

export default FormEditorGuardProvider;
