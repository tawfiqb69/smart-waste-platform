"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import RecyclingForm from "@/components/recycling-form";
import StatusBadge from "@/components/status-badge";

export default function RecyclingDetailPage() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [centers, setCenters] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    Promise.all([apiFetch(`/api/requests/assigned/${id}`), apiFetch("/api/recycling-centers")])
      .then(([requestResponse, centerResponse]) => {
        if (ignore) return;
        setRequest(requestResponse.data);
        setCenters(centerResponse.data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  if (error) return <p className="text-destructive" role="alert">{error}</p>;
  if (!request) return <div className="h-48 animate-pulse rounded-md bg-muted" />;

  const canRecord = request.status === "PAID" || request.status === "COMPLETED";

  return (
    <main className="space-y-4">
      <Link href="/operator/recycling" className="text-sm underline">
        Back to list
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold break-all">{request.requestNumber}</h1>
        <StatusBadge status={request.status} />
      </div>

      {canRecord ? (
        request.items.map((item) => (
          <RecyclingForm
            key={item._id}
            requestId={request._id}
            item={item}
            centers={centers}
            readOnly={request.status === "COMPLETED"}
            // Keep the customer details, and update only the items.
            onSaved={(updated) => setRequest((old) => ({ ...old, items: updated.items }))}
          />
        ))
      ) : (
        <p className="text-muted-foreground">
          Recycling can be recorded only after the customer has paid.
        </p>
      )}
    </main>
  );
}