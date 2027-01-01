"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarCheck,
  Check,
  CircleCheck,
  CircleX,
  CreditCard,
  Inbox,
  Recycle,
  Truck,
  UserCheck,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";

const TYPES = {
  NEW_REQUEST: { label: "New request", icon: Inbox, color: "text-chart-3" },
  REQUEST_APPROVED: { label: "Approved", icon: CircleCheck, color: "text-success" },
  REQUEST_REJECTED: { label: "Rejected", icon: CircleX, color: "text-destructive" },
  REQUEST_ASSIGNED: { label: "Assigned", icon: UserCheck, color: "text-chart-4" },
  PICKUP_SCHEDULED: { label: "Scheduled", icon: CalendarCheck, color: "text-chart-4" },
  WASTE_COLLECTED: { label: "Collected", icon: Truck, color: "text-chart-5" },
  PAYMENT_COMPLETED: { label: "Payment", icon: CreditCard, color: "text-primary" },
  RECYCLING_COMPLETED: { label: "Recycling", icon: Recycle, color: "text-success" },
};

// Where a click goes, for each role.
function linkFor(role, requestId) {
  if (role === "ADMIN") return `/admin/requests?request=${requestId}`;
  if (role === "OPERATOR") return `/operator/requests/${requestId}`;
  return `/dashboard/requests/${requestId}`;
}

export default function NotificationBell({ role }) {
  const router = useRouter();
  const pathname = usePathname();
  const boxRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [result, setResult] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [actionError, setActionError] = useState("");

  // Refresh on page change, open or close, filter change and after an action.
  useEffect(() => {
    let ignore = false;

    apiFetch(`/api/notifications?filter=${filter}`)
      .then((response) => {
        if (!ignore) {
          setResult({ filter, items: response.data, unread: response.meta.unread });
        }
      })
      .catch((error) => {
        if (!ignore) setResult({ filter, items: [], unread: 0, error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [pathname, isOpen, filter, reloadCount]);

  // Close with Escape or a click outside.
  useEffect(() => {
    if (!isOpen) return;

    function handleClick(event) {
      if (!boxRef.current.contains(event.target)) setIsOpen(false);
    }
    function handleKey(event) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  async function markRead(path) {
    setActionError("");
    try {
      await apiFetch(path, { method: "PATCH" });
      setReloadCount((count) => count + 1);
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function openItem(item) {
    if (!item.isRead) await markRead(`/api/notifications/${item._id}/read`);
    if (item.requestId) {
      setIsOpen(false);
      router.push(linkFor(role, item.requestId));
    }
  }

  const unread = result?.unread || 0;
  const isLoading = result?.filter !== filter;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={`Notifications, ${unread} unread`}
        className="relative cursor-pointer rounded-full border bg-card p-2 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-xs font-medium leading-5 text-background">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] animate-in overflow-hidden rounded-xl border bg-popover/90 text-popover-foreground shadow-xl backdrop-blur-xl fade-in zoom-in-95 motion-reduce:animate-none sm:w-96">
          <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
            <h2 className="font-semibold">Notifications</h2>
            <button
              type="button"
              onClick={() => markRead("/api/notifications/read-all")}
              disabled={unread === 0}
              className="cursor-pointer text-xs font-medium text-primary hover:underline disabled:cursor-default disabled:opacity-50 disabled:hover:no-underline"
            >
              Mark all as read
            </button>
          </div>

          <div className="flex gap-1 border-b px-3 py-2 text-xs">
            {["all", "unread"].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`cursor-pointer rounded-full px-3 py-1 font-medium capitalize transition-colors ${
                  filter === value ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          {actionError && <p className="p-3 text-sm text-destructive" role="alert">{actionError}</p>}

          {isLoading ? (
            <div className="m-3 h-24 animate-pulse rounded-lg bg-muted" />
          ) : result.error ? (
            <p className="p-3 text-sm text-destructive" role="alert">{result.error}</p>
          ) : result.items.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <Bell className="mx-auto mb-2 size-6" aria-hidden="true" />
              No notifications.
            </div>
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto">
              {result.items.map((item) => {
                const type = TYPES[item.type] || TYPES.NEW_REQUEST;
                const Icon = type.icon;
                return (
                  <li key={item._id} className={`flex items-start ${item.isRead ? "" : "bg-accent/60"}`}>
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      className="flex min-w-0 flex-1 cursor-pointer gap-3 p-3 text-left text-sm transition-colors hover:bg-muted"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                        <Icon className={`size-4 ${type.color}`} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs text-muted-foreground">
                          {type.label} · {formatDate(item.createdAt)}
                        </span>
                        <span className={`block break-words ${item.isRead ? "" : "font-medium"}`}>
                          {item.message}
                        </span>
                      </span>
                    </button>
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => markRead(`/api/notifications/${item._id}/read`)}
                        aria-label="Mark as read"
                        className="m-2 cursor-pointer rounded-md p-1 hover:bg-background"
                      >
                        <Check className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}