"use client";

import { useMemo, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function buildMenu(status) {
  const s = String(status || "").toLowerCase();
  const items = [{ key: "edit", label: "Edit" }];

  if (s === "archived") items.push({ key: "restore", label: "Restore" });
  else items.push({ key: "archive", label: "Archive" });

  return items;
}

function getConfirmCopy(action) {
  if (action === "archive") {
    return {
      title: "Archive designation?",
      description: "Archived designations are removed from active use. Designations used by active forms cannot be archived.",
      confirmText: "Archive",
    };
  }
  if (action === "restore") {
    return {
      title: "Restore designation?",
      description: "This will restore the designation to active.",
      confirmText: "Restore",
    };
  }
  return { title: "Confirm action", description: "", confirmText: "Confirm" };
}

const DesignationRowActions = ({ item, onEdit, onArchive, onRestore, triggerClassName = "size-7" }) => {
  const [confirmAction, setConfirmAction] = useState("");
  const [loading, setLoading] = useState(false);

  const menu = useMemo(() => buildMenu(item?.status), [item?.status]);

  async function runAction(action) {
    if (!item?.id) return;
    setLoading(true);
    try {
      if (action === "archive") await onArchive?.(item);
      if (action === "restore") await onRestore?.(item);
    } finally {
      setLoading(false);
      setConfirmAction("");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${item?.name || "designation"}`}
          className={buttonVariants({
            variant: "ghost",
            size: "icon-sm",
            className: `${triggerClassName} text-muted-foreground`,
          })}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          {menu.map((m) => (
            <DropdownMenuItem
              key={m.key}
              onClick={() => {
                if (m.key === "edit") onEdit?.(item);
                else setConfirmAction(m.key);
              }}
            >
              {m.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={getConfirmCopy(confirmAction).title}
        description={getConfirmCopy(confirmAction).description}
        confirmText={getConfirmCopy(confirmAction).confirmText}
        loading={loading}
        onClose={() => setConfirmAction("")}
        onConfirm={() => runAction(confirmAction)}
      />
    </>
  );
};
export default DesignationRowActions;
