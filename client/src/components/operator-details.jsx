"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function OperatorDetails({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch(`/api/operators/${id}`)
      .then((response) => setData(response.data))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="text-destructive">{error}</p>;
  if (!data) return <div className="h-40 animate-pulse rounded-md bg-muted" />;

  const { operator, stats, requests } = data;
  const cards = [
    { label: "Assigned", value: stats.total },
    { label: "Completed", value: stats.completed },
    { label: "Collected (kg)", value: stats.weight },
  ];

  return (
    <div className="space-y-4 text-sm">
      <div className="break-words">
        <p className="font-medium">{operator.name}</p>
        <p>{operator.email}</p>
        <p>{operator.phone}</p>
        <p>{operator.isActive ? "Active" : "Inactive"}</p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {cards.map((card) => (
          <div key={card.label} className="rounded-md border p-2">
            <p className="text-lg font-semibold">{card.value}</p>
            <p className="text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-1 font-medium">Latest assigned requests</h3>
        {requests.length === 0 ? (
          <p className="text-muted-foreground">No requests assigned yet.</p>
        ) : (
          <ul>
            {requests.map((request) => (
              <li key={request._id} className="flex justify-between gap-2 border-b py-1">
                <span>{request.requestNumber}</span>
                <span>{request.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}