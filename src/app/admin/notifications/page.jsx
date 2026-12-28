"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronRight,
  Heart,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  UserPlus,
} from "lucide-react";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { relativeTime } from "@/components/common/NotificationBell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAdminNotifications,
  getAdminNotificationsUnreadCount,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "@/services/admin";

const PAGE_SIZE = 20;

const EVENT_META = {
  admin_new_donation: { icon: Heart, tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  admin_high_value_donation: { icon: Sparkles, tone: "border-amber-200 bg-amber-50 text-amber-700" },
  admin_campaign_goal_reached: { icon: Target, tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  admin_new_donor: { icon: UserPlus, tone: "border-sky-200 bg-sky-50 text-sky-700" },
  admin_refund_processed: { icon: RotateCcw, tone: "border-sky-200 bg-sky-50 text-sky-700" },
  admin_dunning_exhausted: { icon: AlertTriangle, tone: "border-red-200 bg-red-50 text-red-700" },
  admin_gateway_failure: { icon: AlertTriangle, tone: "border-red-200 bg-red-50 text-red-700" },
  admin_exchange_rate_failure: { icon: AlertTriangle, tone: "border-amber-200 bg-amber-50 text-amber-700" },
};

const DEFAULT_EVENT_META = { icon: Bell, tone: "border-border bg-muted text-muted-foreground" };

function fullTimestamp(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return "";
  }
}

function NotificationsHeader() {
  const { admin } = useAdminAuth();
  return (
    <div className="hc-animate-fade-up flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-[24px] font-semibold leading-tight text-foreground">Notifications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Admin alerts for donations and payment events
        </p>
      </div>

      <div className="shrink-0">
        <AdminHeaderActions admin={admin} hideBellOnMobile />
      </div>
    </div>
  );
}

const AdminNotificationsPage = () => {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");
  const refreshingRef = useRef(false);

  const load = useCallback(
    async (nextPage, { silent = false } = {}) => {
      if (silent && refreshingRef.current) return;
      if (silent) {
        refreshingRef.current = true;
        setRefreshing(true);
      } else {
        setLoading(true);
        setError("");
      }

      try {
        const [listRes, countRes] = await Promise.all([
          getAdminNotifications({ page: nextPage, limit: PAGE_SIZE, filter }),
          getAdminNotificationsUnreadCount(),
        ]);
        setItems(listRes?.data?.items || []);
        setTotal(Number(listRes?.meta?.pagination?.total) || 0);
        setUnread(Number(countRes?.data?.unread) || 0);
        setPage(nextPage);
      } catch (e) {
        console.error("[admin/notifications] load failed", e);
        if (silent) {
          toast.error("Could not refresh notifications.");
        } else {
          setError("We couldn't load notifications. Check your connection and try again.");
          setItems([]);
          setTotal(0);
        }
      } finally {
        setLoading(false);
        if (silent) {
          refreshingRef.current = false;
          setRefreshing(false);
        }
      }
    },
    [filter, toast],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  useEffect(() => {
    const refreshSilently = () => {
      if (typeof document === "undefined" || document.visibilityState === "hidden") return;
      load(page, { silent: true });
    };
    const timer = window.setInterval(refreshSilently, 60_000);
    window.addEventListener("focus", refreshSilently);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshSilently);
    };
  }, [load, page]);

  async function markItemRead(item) {
    if (!item || item.read) return;

    setItems((prev) => {
      if (filter === "unread") return prev.filter((x) => x.id !== item.id);
      return prev.map((x) => (x.id === item.id ? { ...x, read: true, readAt: new Date().toISOString() } : x));
    });
    if (filter === "unread") setTotal((prev) => Math.max(0, prev - 1));
    setUnread((prev) => Math.max(0, prev - 1));

    try {
      await markAdminNotificationRead(item.id);
    } catch {
      toast.error("Could not mark the notification as read.");
      await load(page, { silent: true });
    }
  }

  async function onOpenItem(item) {
    if (!item.read) await markItemRead(item);
    if (item.link) router.push(item.link);
  }

  async function onMarkAllRead() {
    if (markingAll || unread === 0) return;

    const itemsSnapshot = items;
    const unreadSnapshot = unread;
    setMarkingAll(true);
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    setUnread(0);

    try {
      await markAllAdminNotificationsRead();
    } catch {
      setItems(itemsSnapshot);
      setUnread(unreadSnapshot);
      toast.error("Could not mark all as read. Please try again.");
    } finally {
      setMarkingAll(false);
      await load(filter === "unread" ? 1 : page, { silent: true });
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilter = filter === "unread" ? "unread" : "all";

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <NotificationsHeader />

      <section className="hc-animate-fade-up rounded-2xl border border-border bg-card">
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground">Notification history</h2>
            <p aria-live="polite" aria-atomic="true" className="mt-1 text-sm text-muted-foreground">
              {unread > 0 ? `${unread} unread` : "You're all caught up"}
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => load(page, { silent: true })}
              disabled={loading || refreshing}
              aria-label="Refresh notifications"
              title="Refresh notifications"
              className="size-11 shrink-0 sm:size-9"
            >
              <RefreshCw className={refreshing ? "animate-spin" : ""} />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onMarkAllRead}
              disabled={unread === 0 || loading || markingAll}
              className="min-h-11 flex-1 sm:min-h-0 sm:flex-none"
            >
              {markingAll ? "Marking…" : "Mark all as read"}
            </Button>
          </div>
        </div>

        {error ? (
          <div className="border-t border-border px-5 py-10 text-center">
            <div className="mx-auto flex max-w-md flex-col items-center">
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertIcon size={18} />
              </span>
              <p className="mt-3 text-base font-semibold text-foreground">We couldn't load notifications</p>
              <p className="mt-1 text-sm text-muted-foreground">{error}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => load(page)}
                disabled={loading}
                className="mt-4 min-h-11 sm:min-h-0"
              >
                Try again
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 sm:px-5">
              <div role="group" aria-label="Filter notifications" className="inline-flex rounded-lg bg-muted p-1">
                {[
                  { value: "all", label: "All" },
                  { value: "unread", label: `Unread${unread > 0 ? ` (${unread})` : ""}` },
                ].map((option) => {
                  const active = activeFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFilter(option.value)}
                      aria-pressed={active}
                      className={`min-h-11 rounded-md px-3 text-sm font-medium transition-colors sm:min-h-8 ${
                        active
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border" />

            {loading ? (
              <div className="space-y-3 px-5 py-4">
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-12 text-center">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Bell className="size-5" />
                </span>
                <p className="mt-3 text-base font-semibold text-foreground">
                  {activeFilter === "unread" ? "No unread notifications" : "No notifications yet"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeFilter === "unread"
                    ? "You're all caught up."
                    : "Donation and payment alerts will appear here."}
                </p>
                {activeFilter === "unread" ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setFilter("all")}
                    className="mt-4 min-h-11 sm:min-h-0"
                  >
                    View all notifications
                  </Button>
                ) : null}
              </div>
            ) : (
              <ul>
                {items.map((item) => {
                  const meta = EVENT_META[item.event] || DEFAULT_EVENT_META;
                  const Icon = meta.icon;

                  return (
                    <li key={item.id} className="border-t border-border first:border-t-0">
                      <div
                        className={`flex items-start border-l-4 transition-colors ${
                          item.read
                            ? "border-l-transparent bg-card hover:bg-muted/40"
                            : "border-l-primary bg-muted/40 hover:bg-muted/60"
                        }`}
                      >
                        <div className="relative ml-2 mt-4 shrink-0 sm:ml-3">
                          <span className={`flex size-9 items-center justify-center rounded-full border ${meta.tone}`}>
                            <Icon className="size-4" />
                          </span>
                          {!item.read ? (
                            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-destructive ring-2 ring-card" />
                          ) : null}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenItem(item)}
                          aria-label={`${item.read ? "" : "Unread. "}${item.title}${item.body ? `. ${item.body}` : ""}`}
                          className="flex min-w-0 flex-1 items-start gap-2 py-3.5 pl-3 pr-2 text-left sm:py-4"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className={`min-w-0 text-sm font-semibold ${
                                    item.read ? "text-muted-foreground" : "text-foreground"
                                  }`}
                                >
                                  {item.title}
                                </span>
                                {!item.read ? (
                                  <Badge variant="secondary" className="shrink-0 text-[11px]">
                                    Unread
                                  </Badge>
                                ) : null}
                              </span>
                              <span
                                className="shrink-0 text-xs text-muted-foreground"
                                title={fullTimestamp(item.createdAt)}
                              >
                                {relativeTime(item.createdAt)}
                              </span>
                            </span>
                            {item.body ? (
                              <span className="mt-0.5 block text-[13px] text-muted-foreground">{item.body}</span>
                            ) : null}
                          </span>
                          {item.link ? (
                            <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                          ) : null}
                        </button>

                        {!item.read ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => markItemRead(item)}
                            aria-label={`Mark "${item.title}" as read`}
                            title="Mark as read"
                            className="mr-1 mt-2 size-11 shrink-0 sm:mr-2 sm:size-9"
                          >
                            <Check className="size-4" />
                          </Button>
                        ) : (
                          <span className="mr-1 mt-2 w-11 shrink-0 sm:mr-2 sm:w-9" aria-hidden="true" />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {total > 0 ? (
              <div className="border-t border-border px-4 py-4 sm:px-5">
                <AdminTablePagination
                  page={page}
                  totalPages={totalPages}
                  onPrev={() => load(Math.max(1, page - 1))}
                  onNext={() => load(Math.min(totalPages, page + 1))}
                  onPageChange={(next) => load(next)}
                  disabled={loading}
                  summary={
                    <PaginationSummary
                      page={page}
                      limit={PAGE_SIZE}
                      total={total}
                      label={total === 1 ? "notification" : "notifications"}
                    />
                  }
                />
              </div>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
};

export default AdminNotificationsPage;
