"use client";

import { useMemo } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initialsFromAdmin(admin) {
  if (!admin) return "A";
  const raw = admin.name || admin.fullName || admin.email || "Admin";
  const parts = String(raw).trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] || "A";
  const second = (parts.length > 1 ? parts[parts.length - 1]?.[0] : undefined) || "";
  return `${first}${second}`.toUpperCase();
}

const AdminAvatarMenu = ({ admin }) => {
  const { logout } = useAdminAuth();
  const initials = useMemo(() => initialsFromAdmin(admin), [admin]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open user menu"
        className={buttonVariants({
          variant: "secondary",
          size: "icon",
          className: "h-10 w-10 rounded-full text-[13px] font-semibold",
        })}
      >
        {initials}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[200px]">
        <DropdownMenuItem onClick={logout}>Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default AdminAvatarMenu;
