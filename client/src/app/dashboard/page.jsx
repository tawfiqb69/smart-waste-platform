"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CircleCheck,
  ClipboardList,
  Clock,
  Plus,
  Scale,
  Wallet,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import StatusBadge from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";

// COLLECTED is skipped: a request moves straight to AWAITING_PAYMENT.
const STATUSES = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

// Green for finished, grey for stopped, burgundy for in progress
function barColor(status) {
  if (status === "PAID" || status === "COMPLETED") return "bg-success";
  if (status === "REJECTED" || status === "CANCELLED") return "bg-muted-foreground/60";
  return "bg-primary";
}

export default function CustomerDashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    apiFetch("/api/dashboard/customer")
      .then((response) => {
        if (!ignore) setStats(response.data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });

    return () => {
      ignore = true;
    };
  }, []);

  if (error) {
    return (
      <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
        {error}
      </p>
    );
  }

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  const cards = [
    { label: "Total requests", value: stats.totalRequests, icon: ClipboardList },
    { label: "Pending requests", value: stats.pending, icon: Clock },
    { label: "Scheduled pickups", value: stats.scheduled, icon: CalendarClock },
    { label: "Completed collections", value: stats.completed, icon: CircleCheck },
    { label: "Total waste collected", value: `${stats.totalWeight} kg`, icon: Scale },
    { label: "Total amount paid", value: formatMoney(stats.totalPaid), icon: Wallet },
  ];

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Your pickups at a glance.</p>
        </div>
        <Link href="/dashboard/request-pickup" className={buttonVariants({ size: "lg" })}>
          <Plus className="size-4" />
          Request a pickup
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="h-full rounded-xl border bg-card p-4">
            <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
              <Icon className="size-5" />
            </span>
            <p className="text-xl font-bold break-words sm:text-2xl">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border bg-card p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Recent requests</h2>
            <Link href="/dashboard/requests" className="text-sm font-medium text-primary underline">
              View all
            </Link>
          </div>

          {stats.recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No requests yet. Request your first pickup to see it here.
            </p>
          ) : (
            <ul className="divide-y">
              {stats.recent.map((request) => (
                <li key={request._id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <Link href={`/dashboard/requests/${request._id}`} className="font-medium break-all underline">
                      {request.requestNumber}
                    </Link>
                    <p className="break-words text-muted-foreground">
                      {request.items.map((item) => item.categoryName).join(", ")}
                    </p>
                    <p className="text-muted-foreground">
                      {formatDate(request.createdAt)} · {formatMoney(request.finalFee ?? request.estimatedFee)}
                      {request.finalFee == null && " (estimate)"}
                    </p>
                  </div>
                  <StatusBadge status={request.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="min-w-0 rounded-xl border bg-card p-4">
          <h2 className="mb-4 text-lg font-semibold">Request status overview</h2>
          <ul className="space-y-3">
            {STATUSES.map((status) => {
              const count = stats.statusCounts[status] || 0;
              const percent = stats.totalRequests ? (count / stats.totalRequests) * 100 : 0;
              const label = status.charAt(0) + status.slice(1).toLowerCase().replaceAll("_", " ");

              return (
                <li key={status} className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>{label}</span>
                    <span className="font-medium">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div className={`h-2 rounded-full ${barColor(status)}`} style={{ width: `${percent}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}