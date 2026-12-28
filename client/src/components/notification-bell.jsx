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
  NEW_REQUEST: { label: "New request", icon: Inbox, color: "text-amber-600" },
  REQUEST_APPROVED: { label: "Approved", icon: CircleCheck, color: "text-blue-600" },
  REQUEST_REJECTED: { label: "Rejected", icon: CircleX, color: "text-red-600" },
  REQUEST_ASSIGNED: { label: "Assigned", icon: UserCheck, color: "text-indigo-600" },
  PICKUP_SCHEDULED: { label: "Scheduled", icon: CalendarCheck, color: "text-indigo-600" },
  WASTE_COLLECTED: { label: "Collected", icon: Truck, color: "text-purple-600" },
  PAYMENT_COMPLETED: { label: "Payment", icon: CreditCard, color: "text-teal-600" },
  RECYCLING_COMPLETED: { label: "Recycling", icon: Recycle, color: "text-emerald-600" },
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
        className="relative cursor-pointer rounded-full border p-2 hover:bg-muted"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-red-600 px-1 text-xs leading-5 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-background/80 shadow-xl backdrop-blur-xl animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between gap-2 border-b p-3">
            <h2 className="font-semibold">Notifications</h2>
            <button
              type="button"
              onClick={() => markRead("/api/notifications/read-all")}
              disabled={unread === 0}
              className="cursor-pointer text-xs underline disabled:cursor-default disabled:opacity-50"
            >
              Mark all as read
            </button>
          </div>

          <div className="flex gap-1 border-b p-2 text-xs">
            {["all", "unread"].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`cursor-pointer rounded-full px-3 py-1 capitalize ${
                  filter === value ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          {actionError && <p className="p-3 text-sm text-destructive" role="alert">{actionError}</p>}

          {isLoading ? (
            <div className="m-3 h-24 animate-pulse rounded-md bg-muted" />
          ) : result.error ? (
            <p className="p-3 text-sm text-destructive" role="alert">{result.error}</p>
          ) : result.items.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No notifications.</p>
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto">
              {result.items.map((item) => {
                const type = TYPES[item.type] || TYPES.NEW_REQUEST;
                const Icon = type.icon;
                return (
                  <li key={item._id} className={`flex items-start ${item.isRead ? "" : "bg-muted/60"}`}>
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      className="flex min-w-0 flex-1 cursor-pointer gap-3 p-3 text-left text-sm hover:bg-muted"
                    >
                      <Icon className={`mt-0.5 size-4 shrink-0 ${type.color}`} aria-hidden="true" />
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