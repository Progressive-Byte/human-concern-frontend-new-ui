import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  OPERATOR_LABELS,
  blockLabel,
  createBlock,
  findFormulaProblem,
  isVariableComplete,
  testFormula,
  variableLabel,
} from "./formulaBlocks";

const DRAG_START_DISTANCE = 5;

const BLOCK_STYLES = {
  base: "border-primary/40 bg-primary/10 text-foreground",
  variable: "border-border bg-background text-foreground",
  number: "border-border bg-background text-foreground",
  symbol: "border-border bg-muted font-mono text-foreground",
  unknown: "border-destructive bg-destructive/10 text-destructive",
};

// A button that can also be dragged with a mouse, a pen or a finger.
function DragButton({ onDragMove, onDrop, onDragCancel, onClick, className, ...props }) {
  const start = useRef(null);
  const dragged = useRef(false);

  return (
    <button
      type="button"
      {...props}
      className={cn("cursor-grab touch-none select-none", className)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, y: event.clientY };
        dragged.current = false;
      }}
      onPointerMove={(event) => {
        if (!start.current) return;
        const distance = Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y);
        if (!dragged.current && distance < DRAG_START_DISTANCE) return;
        dragged.current = true;
        onDragMove(event.clientX, event.clientY);
      }}
      onPointerUp={(event) => {
        if (start.current && dragged.current) onDrop(event.clientX, event.clientY);
        start.current = null;
      }}
      onPointerCancel={() => {
        start.current = null;
        onDragCancel();
      }}
      onClick={(event) => {
        // The browser sends a click after a drag too. `detail` is 0 for a keyboard click.
        if (dragged.current && event.detail !== 0) return;
        onClick?.();
      }}
    />
  );
}

const FormulaCanvas = ({ blocks, inputs, baseUnitAmount, onChangeBlocks }) => {
  const canvasRef = useRef(null);
  // { block, x, y, index }. `index` is null while the block is outside the canvas.
  const [drag, setDrag] = useState(null);
  const [samples, setSamples] = useState({});

  const problem = findFormulaProblem({ blocks, inputs });
  const baseAmount = Number(String(baseUnitAmount ?? "").trim()) || 0;
  const price = problem ? null : testFormula({ blocks, inputs, baseAmount, samples });

  const palette = [
    { key: "base", kind: "base", value: "", label: "Base amount" },
    ...inputs.filter(isVariableComplete).map((input, index) => ({
      key: input.id,
      kind: "variable",
      value: input.id,
      label: variableLabel(input, index),
    })),
    ...Object.entries(OPERATOR_LABELS).map(([value, label]) => ({ key: value, kind: "symbol", value, label })),
  ];

  // The blocks read like words in a sentence and can wrap onto more lines.
  function dropIndexAt(x, y) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const area = canvas.getBoundingClientRect();
    if (x < area.left || x > area.right || y < area.top || y > area.bottom) return null;

    const rects = Array.from(canvas.querySelectorAll("[data-formula-block]"), (el) => el.getBoundingClientRect());
    const index = rects.findIndex(
      (rect) => y < rect.top || (y <= rect.bottom && x < rect.left + rect.width / 2)
    );
    return index === -1 ? rects.length : index;
  }

  function moveBlock(from, to) {
    if (to < 0 || to >= blocks.length) return;
    const next = [...blocks];
    const [block] = next.splice(from, 1);
    next.splice(to, 0, block);
    onChangeBlocks(next);
  }

  const removeBlock = (id) => onChangeBlocks(blocks.filter((block) => block.id !== id));

  function dropBlock(block, x, y) {
    setDrag(null);
    const index = dropIndexAt(x, y);
    const from = blocks.findIndex((item) => item.id === block.id);

    if (from === -1) {
      if (index !== null) onChangeBlocks([...blocks.slice(0, index), block, ...blocks.slice(index)]);
    } else if (index === null) {
      removeBlock(block.id);
    } else {
      moveBlock(from, index > from ? index - 1 : index);
    }
  }

  function handleBlockKeyDown(event, index) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      moveBlock(index, event.key === "ArrowLeft" ? index - 1 : index + 1);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeBlock(blocks[index].id);
    }
  }

  return (
    <div className="space-y-3">
      <div
        ref={canvasRef}
        role="group"
        aria-label="Formula canvas"
        className={cn(
          "flex min-h-32 flex-wrap content-start items-center gap-2 rounded-xl border border-dashed bg-background p-3",
          "bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px]",
          drag && drag.index !== null ? "border-primary" : "border-border"
        )}
      >
        {blocks.length === 0 ? (
          <p className="w-full py-8 text-center text-xs text-muted-foreground">Drop blocks here</p>
        ) : null}

        {blocks.map((block, index) => {
          const label = blockLabel(block, inputs);
          const isLast = index === blocks.length - 1;
          return (
            <div
              key={block.id}
              data-formula-block
              className={cn(
                "relative flex h-10 items-center rounded-lg border text-sm shadow-xs",
                BLOCK_STYLES[block.kind],
                problem?.blockId === block.id ? "border-destructive ring-2 ring-destructive/20" : "",
                drag?.block.id === block.id ? "opacity-40" : ""
              )}
            >
              {drag?.index === index ? <span className="absolute -left-1.5 h-10 w-1 rounded bg-primary" /> : null}
              {isLast && drag?.index === blocks.length ? (
                <span className="absolute -right-1.5 h-10 w-1 rounded bg-primary" />
              ) : null}

              <DragButton
                aria-label={`${label}, block ${index + 1} of ${blocks.length}. Use the arrow keys to move it and Delete to remove it.`}
                onKeyDown={(event) => handleBlockKeyDown(event, index)}
                onDragMove={(x, y) => setDrag({ block, x, y, index: dropIndexAt(x, y) })}
                onDrop={(x, y) => dropBlock(block, x, y)}
                onDragCancel={() => setDrag(null)}
                className="h-full rounded-l-lg pl-2.5 pr-1"
              >
                {label}
              </DragButton>
              <button
                type="button"
                onClick={() => removeBlock(block.id)}
                aria-label={`Remove ${label}`}
                className="flex h-full w-7 items-center justify-center rounded-r-lg text-muted-foreground hover:text-destructive"
              >
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {problem ? (
        <p role="status" className="text-xs text-muted-foreground">{problem.message}</p>
      ) : null}

      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">Drag a block onto the canvas, or click it to add it at the end.</p>
        <div className="flex flex-wrap gap-1.5">
          {palette.map((item) => (
            <DragButton
              key={item.key}
              aria-label={`Add ${item.label}`}
              onClick={() => onChangeBlocks([...blocks, createBlock(item.kind, item.value)])}
              onDragMove={(x, y) => setDrag({ block: item, x, y, index: dropIndexAt(x, y) })}
              onDrop={(x, y) => dropBlock(createBlock(item.kind, item.value), x, y)}
              onDragCancel={() => setDrag(null)}
              className={cn("h-9 min-w-9 rounded-lg border px-2.5 text-sm hover:border-primary/60", BLOCK_STYLES[item.kind])}
            >
              {item.label}
            </DragButton>
          ))}
        </div>
      </div>

      {problem ? null : (
        <div className="space-y-3 rounded-xl border border-border bg-background p-3">
          <p className="text-xs text-muted-foreground">
            Test the price. These numbers are not saved. Base amount is ${baseAmount}.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            {inputs.map((input, index) => (
              <div key={input.id} className="space-y-1">
                <Label htmlFor={`formula-test-${input.id}`} className="text-xs">{variableLabel(input, index)}</Label>
                <Input
                  id={`formula-test-${input.id}`}
                  type="number"
                  value={samples[input.id] ?? "1"}
                  onChange={(event) => setSamples((prev) => ({ ...prev, [input.id]: event.target.value }))}
                  className="h-9 w-24"
                />
              </div>
            ))}
            <p role="status" className="ml-auto text-lg font-semibold tabular-nums text-foreground">
              {price === null ? "No price" : `$${Math.max(0, Math.round(price * 100) / 100)}`}
            </p>
          </div>
          {price === null ? (
            <p className="text-xs text-destructive">A number is divided by 0. The donor will pay the base amount.</p>
          ) : null}
          {price !== null && price <= 0 ? (
            <p className="text-xs text-destructive">The price is 0 or less here. The donor will pay $0.</p>
          ) : null}
        </div>
      )}

      {drag
        ? createPortal(
            <div
              className={cn(
                "pointer-events-none fixed z-[100] flex h-10 -translate-x-1/2 -translate-y-1/2 items-center rounded-lg border px-3 text-sm shadow-lg",
                BLOCK_STYLES[drag.block.kind],
                "bg-background"
              )}
              style={{ left: drag.x, top: drag.y }}
            >
              {blockLabel(drag.block, inputs)}
            </div>,
            document.body
          )
        : null}
    </div>
  );
};

export default FormulaCanvas;
