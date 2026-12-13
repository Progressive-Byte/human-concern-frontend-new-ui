"use client";

import { useEffect, useRef } from "react";
import { Bold, Italic, List, ListOrdered, Underline, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const TOOLS = [
  { command: "bold", label: "Bold", Icon: Bold },
  { command: "italic", label: "Italic", Icon: Italic },
  { command: "underline", label: "Underline", Icon: Underline },
  { command: "insertUnorderedList", label: "Bullet list", Icon: List },
  { command: "insertOrderedList", label: "Numbered list", Icon: ListOrdered },
];

function isBlank(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .trim().length === 0;
}

const RichTextEditor = ({ value = "", onChange, disabled = false, placeholder = "" }) => {
  const editor = useRef(null);

  /* Load a saved value, but never while the donor is typing in the field. */
  useEffect(() => {
    const el = editor.current;
    if (!el) return;
    const next = value || "";
    if (el.innerHTML !== next && document.activeElement !== el) {
      el.innerHTML = next;
    }
  }, [value]);

  function emit() {
    const el = editor.current;
    if (!el) return;
    onChange?.(isBlank(el.innerHTML) ? "" : el.innerHTML);
  }

  function run(command) {
    if (disabled) return;
    editor.current?.focus();
    document.execCommand(command, false);
    emit();
  }

  function clear() {
    if (disabled || !editor.current) return;
    editor.current.innerHTML = "";
    editor.current.focus();
    emit();
  }

  /* Pasted HTML is dropped; only the words are kept, so a pasted page cannot bring styles in. */
  function onPaste(event) {
    if (disabled) return;
    event.preventDefault();
    const text = event.clipboardData?.getData("text/plain") || "";
    document.execCommand("insertText", false, text);
    emit();
  }

  return (
    <Card className={`gap-4 overflow-hidden border bg-background p-0 ${disabled ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/50 p-1.5">
        {TOOLS.map((tool) => {
          const Icon = tool.Icon;
          return (
            <Button
              key={tool.command}
              type="button"
              variant="ghost"
              size="icon-sm"
              title={tool.label}
              aria-label={tool.label}
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(tool.command)}
            >
              <Icon />
            </Button>
          );
        })}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          title="Clear"
          aria-label="Clear"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={clear}
          className="ml-auto gap-1 text-muted-foreground"
        >
          <X />
          Clear
        </Button>
      </div>

      <div
        ref={editor}
        contentEditable={!disabled}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder}
        onInput={emit}
        onBlur={emit}
        onPaste={onPaste}
        className="hc-rich-editor min-h-[120px] w-full px-3 py-2.5 text-sm text-foreground outline-none"
      />
    </Card>
  );
};

export default RichTextEditor;
