"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import StatusBadge from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";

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

  if (error) return <p className="text-destructive" role="alert">{error}</p>;
  if (!stats) return <div className="h-64 animate-pulse rounded-md bg-muted" />;

  const cards = [
    { label: "Total requests", value: stats.totalRequests },
    { label: "Pending requests", value: stats.pending },
    { label: "Scheduled pickups", value: stats.scheduled },
    { label: "Completed collections", value: stats.completed },
    { label: "Total waste collected", value: `${stats.totalWeight} kg` },
    { label: "Total amount paid", value: formatMoney(stats.totalPaid) },
  ];

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Link href="/dashboard/request-pickup" className="text-sm underline">
          Request a pickup
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent>
              <p className="text-sm text-muted-foreground">{card.label}</p>
              <p className="text-2xl font-semibold break-words">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Recent requests</h2>
          {stats.recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No requests yet.</p>
          ) : (
            <ul className="divide-y rounded-md border">
              {stats.recent.map((request) => (
                <li key={request._id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                  <div className="min-w-0">
                    <Link href={`/dashboard/requests/${request._id}`} className="font-medium underline break-all">
                      {request.requestNumber}
                    </Link>
                    <p className="text-muted-foreground break-words">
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

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Request status overview</h2>
          <ul className="space-y-3 rounded-md border p-3">
            {STATUSES.map((status) => {
              const count = stats.statusCounts[status] || 0;
              const percent = stats.totalRequests ? (count / stats.totalRequests) * 100 : 0;

              return (
                <li key={status} className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>{status.replaceAll("_", " ")}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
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