"use client";

import { useMemo, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function buildMenu({ isSelf, status }) {
  const items = [{ key: "edit", label: "Edit" }];

  if (!isSelf) {
    if (String(status || "").toLowerCase() === "active") {
      items.push({ key: "deactivate", label: "Deactivate" });
    } else {
      items.push({ key: "activate", label: "Activate" });
    }
    items.push({ key: "reset-password", label: "Reset Password" });
  }

  return items;
}

function getConfirmCopy(action) {
  if (action === "deactivate") {
    return {
      title: "Deactivate user?",
      description: "A disabled user cannot sign in to the admin panel.",
      confirmText: "Deactivate",
    };
  }
  if (action === "activate") {
    return {
      title: "Activate user?",
      description: "This will restore the user's access to the admin panel.",
      confirmText: "Activate",
    };
  }
  return { title: "Confirm action", description: "", confirmText: "Confirm" };
}

const UserRowActions = ({ item, onEdit, onResetPassword, onSetStatus }) => {
  const { admin } = useAdminAuth();

  const [confirmAction, setConfirmAction] = useState("");
  const [loading, setLoading] = useState(false);

  const isSelf = Boolean(admin?.id && item?.id && String(admin.id) === String(item.id));
  const menu = useMemo(() => buildMenu({ isSelf, status: item?.status }), [isSelf, item?.status]);

  async function runAction(action) {
    if (!item?.id) return;
    setLoading(true);
    try {
      if (action === "activate") await onSetStatus?.(item, "active");
      if (action === "deactivate") await onSetStatus?.(item, "disabled");
    } finally {
      setLoading(false);
      setConfirmAction("");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Row actions" className={buttonVariants({ variant: "ghost", size: "icon" })}>
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          {menu.map((m) => (
            <DropdownMenuItem
              key={m.key}
              onClick={() => {
                if (m.key === "edit") onEdit?.(item);
                else if (m.key === "reset-password") onResetPassword?.(item);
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

export default UserRowActions;
