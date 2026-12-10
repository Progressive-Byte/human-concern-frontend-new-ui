"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon } from "@/components/common/SvgIcon";
import useNotifications from "@/hooks/useNotifications";
import { relativeTime } from "@/components/common/NotificationBell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const AdminNotificationBell = () => {
  const router = useRouter();
  const { items, unreadCount, markRead, markAllRead, refresh } = useNotifications("admin");
  const viewAllHref = "/admin/notifications";

  const onOpenItem = async (item) => {
    if (!item.read) await markRead(item.id);
    router.push(item.link || viewAllHref);
  };

  return (
    <Popover onOpenChange={(open) => { if (open) refresh(); }}>
      <PopoverTrigger
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        className={buttonVariants({
          variant: "outline",
          size: "icon",
          className: "relative h-10 w-10 rounded-full",
        })}
      >
        <span className="[&>svg]:size-[18px]">{BellIcon}</span>
        {unreadCount > 0 ? (
          <Badge className="absolute -right-1 -top-1 h-5 min-w-5 rounded-full bg-red-600 px-1 text-[11px] text-white">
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
              className={buttonVariants({ variant: "link", size: "sm", className: "h-auto px-0 text-xs font-medium" })}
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
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      item.read ? "bg-transparent" : "bg-primary"
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold text-foreground">{item.title}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{relativeTime(item.createdAt)}</span>
                    </span>
                    {item.body ? (
                      <span className="mt-0.5 line-clamp-2 block text-[12px] text-muted-foreground">{item.body}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <Link
          href={viewAllHref}
          className="block border-t px-4 py-3 text-center text-[13px] font-medium text-foreground transition-colors hover:bg-muted/50"
        >
          View all
        </Link>
      </PopoverContent>
    </Popover>
  );
};

export default AdminNotificationBell;
