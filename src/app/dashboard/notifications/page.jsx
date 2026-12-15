"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { relativeTime } from "@/components/common/NotificationBell";
import {
  getUserNotifications,
  getUserNotificationsUnreadCount,
  markUserNotificationRead,
  markAllUserNotificationsRead,
} from "@/services/notificationService";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 20;

const NotificationsPage = () => {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (nextPage) => {
    setLoading(true);
    setError("");
    try {
      const [listRes, countRes] = await Promise.all([
        getUserNotifications({ page: nextPage, limit: PAGE_SIZE }),
        getUserNotificationsUnreadCount(),
      ]);
      setItems(listRes?.data?.items || []);
      setTotal(Number(listRes?.meta?.pagination?.total) || 0);
      setUnread(Number(countRes?.data?.unread) || 0);
      setPage(nextPage);
    } catch (e) {
      setError(e?.message || "Failed to load notifications.");
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const onOpenItem = async (item) => {
    if (!item.read) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
      setUnread((prev) => Math.max(0, prev - 1));
      try {
        await markUserNotificationRead(item.id);
      } catch {
        load(page);
      }
    }
    if (item.link) router.push(item.link);
  };

  const onMarkAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    setUnread(0);
    try {
      await markAllUserNotificationsRead();
    } finally {
      load(page);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <DashboardHeader title="Notifications" subtitle="Updates about your donations and payments" />

      <div className="flex-1 space-y-5 p-4 md:p-6">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>All notifications</CardTitle>
            <CardDescription>
              {unread > 0 ? `${unread} unread` : "You're all caught up"}
            </CardDescription>
            <CardAction>
              <Button type="button" variant="outline" size="sm" onClick={onMarkAllRead} disabled={unread === 0}>
                Mark all as read
              </Button>
            </CardAction>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <Empty className="border-0">
                <EmptyHeader>
                  <EmptyTitle>No notifications yet</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="space-y-1">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className={`flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-muted/50 ${
                        item.read ? "" : "bg-muted/40"
                      }`}
                    >
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          item.read ? "bg-transparent" : "bg-[#EA3335]"
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">{item.title}</span>
                          <span className="text-xs text-muted-foreground">{relativeTime(item.createdAt)}</span>
                        </span>
                        {item.body ? (
                          <span className="mt-0.5 block text-sm text-muted-foreground">{item.body}</span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>

          {totalPages > 1 ? (
            <CardFooter className="justify-between">
              <div className="text-sm text-muted-foreground">{`Showing page ${page} of ${totalPages}`}</div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => load(page - 1)}
                  disabled={page <= 1}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => load(page + 1)}
                  disabled={page >= totalPages}
                >
                  Next
                </Button>
              </div>
            </CardFooter>
          ) : null}
        </Card>
      </div>
    </>
  );
};

export default NotificationsPage;
