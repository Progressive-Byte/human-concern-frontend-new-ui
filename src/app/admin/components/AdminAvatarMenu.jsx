"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button } from "@/components/ui/button";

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
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const [portalNode, setPortalNode] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });

  const initials = useMemo(() => initialsFromAdmin(admin), [admin]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    setPortalNode(document.body);
  }, []);

  useEffect(() => {
    if (!open) return;
    function recalcPos() {
      const rect = btnRef.current?.getBoundingClientRect?.();
      if (!rect) return;
      const top = rect.bottom + 8;
      const right = Math.max(8, window.innerWidth - rect.right);
      setMenuPos({ top, right });
    }
    recalcPos();
    window.addEventListener("resize", recalcPos);
    window.addEventListener("scroll", recalcPos, true);
    return () => {
      window.removeEventListener("resize", recalcPos);
      window.removeEventListener("scroll", recalcPos, true);
    };
  }, [open]);

  useEffect(() => {
    function onPointerDown(e) {
      const root = rootRef.current;
      const btn = btnRef.current;
      const menu = menuRef.current;
      if (btn && btn.contains(e.target)) return;
      if (root && root.contains(e.target)) return;
      if (menu && menu.contains(e.target)) return;
      setOpen(false);
    }

    function onKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div ref={rootRef} className={`relative ${open ? "z-[120]" : ""}`}>
      <Button
        ref={btnRef}
        type="button"
        variant="secondary"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open user menu"
        className="h-10 w-10 rounded-full bg-[#F3F4F6] text-[13px] font-semibold text-[#111827] hover:bg-[#EEF2FF] hover:shadow-sm focus-visible:ring-2 focus-visible:ring-[#111827]/15"
      >
        {initials}
      </Button>

      {open && portalNode
        ? createPortal(
            <div
              ref={menuRef}
              className="hc-animate-dropdown fixed z-[200] w-[200px] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-md"
              style={{ top: menuPos.top, right: menuPos.right }}
            >
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="h-auto w-full justify-start rounded-none px-4 py-3 text-sm text-[#111827] hover:bg-[#F3F4F6]"
              >
                Log out
              </Button>
            </div>,
            portalNode
          )
        : null}
    </div>
  );
}

export default AdminAvatarMenu;
