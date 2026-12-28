"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import useNotifications from "@/hooks/useNotifications";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const VIEW_ALL = {
  admin: "/admin/notifications",
  donor: "/dashboard/notifications",
};

export function relativeTime(value) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return "";
  const diff = Date.now() - then;
  if (diff < 60_000) return "just now";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const date = new Date(then);
  const now = new Date();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

const NotificationBell = ({ scope = "donor" }) => {
  const router = useRouter();
  const { items, unreadCount, markRead, markAllRead, refresh } = useNotifications(scope);
  const [open, setOpen] = useState(false);

  const viewAllHref = VIEW_ALL[scope] || VIEW_ALL.donor;

  const onOpenItem = async (item) => {
    setOpen(false);
    if (!item.read) await markRead(item.id);
    router.push(item.link || viewAllHref);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) refresh();
      }}
    >
      <PopoverTrigger
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        className={buttonVariants({
          variant: "outline",
          size: "icon",
          className: "relative h-10 w-10 rounded-full",
        })}
      >
        <Bell className="size-[18px]" />
        {unreadCount > 0 ? (
          <Badge className="absolute -right-1 -top-1 h-5 min-w-5 rounded-full bg-[#EA3335] px-1 text-xs text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </Badge>
        ) : null}
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[320px] gap-0 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="text-sm font-semibold text-foreground">Notifications</span>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllRead}
              className={buttonVariants({
                variant: "link",
                size: "sm",
                className: "h-auto px-0 text-xs font-medium",
              })}
            >
              Mark all as read
            </button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-muted-foreground">Nothing yet</div>
        ) : (
          <ul className="max-h-[320px] overflow-y-auto">
            {items.map((item) => (
              <li key={item.id} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="flex w-full items-start gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                >
                  <span
                    className={`mt-1.5 size-1.5 shrink-0 rounded-full ${
                      item.read ? "bg-transparent" : "bg-[#EA3335]"
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {item.title}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {relativeTime(item.createdAt)}
                      </span>
                    </span>
                    {item.body ? (
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                        {item.body}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <Link
          href={viewAllHref}
          onClick={() => setOpen(false)}
          className="block border-t px-4 py-3 text-center text-sm font-medium text-foreground transition-colors hover:bg-muted/50"
        >
          View all
        </Link>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
