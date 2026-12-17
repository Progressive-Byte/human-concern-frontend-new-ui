import { useRef } from "react";

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, [data-slot="switch"], [role="switch"], [role="button"], [role="combobox"], [role="checkbox"], [role="radio"], [contenteditable="true"]';

/** Makes the empty part of a settings row toggle its switch. */
export default function useToggleRow() {
  const rowRef = useRef(null);

  function onRowClick(event) {
    if (event.defaultPrevented) return;
    if (event.target?.closest?.(INTERACTIVE_SELECTOR)) return;
    const toggle = rowRef.current?.querySelector('[data-slot="switch"]');
    if (!toggle) return;
    if (
      toggle.disabled ||
      toggle.getAttribute("aria-disabled") === "true" ||
      toggle.hasAttribute("data-disabled")
    ) {
      return;
    }
    toggle.click();
  }

  return { rowRef, onRowClick };
}
