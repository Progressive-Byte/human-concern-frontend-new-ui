"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import FieldError from "./FieldError";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function splitTokens(text) {
  return String(text || "")
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

const TagInput = ({
  label,
  placeholder = "",
  values = [],
  onChange,
  error = "",
  helper = "",
  max = 10,
  validateToken,
}) => {
  const [input, setInput] = useState("");
  const rows = useMemo(() => (Array.isArray(values) ? values : []), [values]);

  function addTokens(tokens) {
    const next = [...rows];
    for (const token of tokens) {
      if (next.length >= max) break;
      if (next.includes(token)) continue;
      next.push(token);
    }
    onChange?.(next);
  }

  function removeToken(token) {
    onChange?.(rows.filter((v) => v !== token));
  }

  return (
    <div className="space-y-1.5">
      {label ? <Label>{label}</Label> : null}

      <div className="flex min-h-9 flex-wrap items-center gap-2 rounded-lg border border-input bg-transparent px-2 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        {rows.map((t) => (
          <Badge key={t} variant="secondary" className="gap-1">
            <span className="max-w-[220px] truncate">{t}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Remove"
              onClick={() => removeToken(t)}
              className="-mr-1"
            >
              <X />
            </Button>
          </Badge>
        ))}

        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              const tokens = splitTokens(input);
              if (tokens.length) addTokens(tokens.filter((t) => (validateToken ? validateToken(t) : true)));
              setInput("");
            }
            if (e.key === "Backspace" && !input && rows.length) {
              removeToken(rows[rows.length - 1]);
            }
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            const tokens = splitTokens(text);
            if (tokens.length) {
              e.preventDefault();
              addTokens(tokens.filter((t) => (validateToken ? validateToken(t) : true)));
            }
          }}
          placeholder={placeholder}
          className="h-7 min-w-[160px] flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
        />
      </div>

      {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
      <FieldError message={error} />
    </div>
  );
}
export default TagInput;
