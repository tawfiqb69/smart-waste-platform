"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import StatusBadge from "@/components/status-badge";

export default function OperatorDetails({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch(`/api/operators/${id}`)
      .then((response) => setData(response.data))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="text-destructive" role="alert">{error}</p>;
  if (!data) return <div className="h-40 animate-pulse rounded-xl bg-muted" role="status" aria-label="Loading operator" />;

  const { operator, stats, requests } = data;
  const cards = [
    { label: "Assigned", value: stats.total },
    { label: "Completed", value: stats.completed },
    { label: "Collected (kg)", value: stats.weight },
  ];

  return (
    <div className="min-w-0 space-y-4 text-sm">
      <div className="space-y-1 rounded-xl border bg-card p-4 break-words">
        <p className="font-semibold">{operator.name}</p>
        <p className="break-all text-muted-foreground">{operator.email}</p>
        <p className="text-muted-foreground">{operator.phone}</p>
        <StatusBadge status={operator.isActive ? "ACTIVE" : "INACTIVE"} />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {cards.map((card) => (
          <div key={card.label} className="min-w-0 rounded-xl border bg-card p-2">
            <p className="text-lg font-bold break-words">{card.value}</p>
            <p className="text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4">
        <h3 className="mb-2 font-semibold">Latest assigned requests</h3>
        {requests.length === 0 ? (
          <p className="text-muted-foreground">No requests assigned yet.</p>
        ) : (
          <ul className="divide-y">
            {requests.map((request) => (
              <li key={request._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="break-all">{request.requestNumber}</span>
                <StatusBadge status={request.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}