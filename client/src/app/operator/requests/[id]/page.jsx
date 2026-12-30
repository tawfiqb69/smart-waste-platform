"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import StatusBadge from "@/components/status-badge";
import ScheduleForm from "@/components/schedule-form";
import CollectionForm from "@/components/collection-form";

function Info({ label, children }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

export default function OperatorRequestDetailsPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    let ignore = false;

    apiFetch(`/api/requests/assigned/${id}`)
      .then((response) => {
        if (!ignore) setResult({ id, request: response.data });
      })
      .catch((error) => {
        if (!ignore) setResult({ id, error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  if (result?.id !== id) return <div className="h-64 animate-pulse rounded-md bg-muted" />;
  if (result.error) {
    return <p className="text-destructive" role="alert">{result.error}</p>;
  }

  const { request } = result;
  const customer = request.customerId;

  return (
    <main className="space-y-6 text-sm">
      <Link href="/operator/requests" className="underline">
        Back to assigned requests
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold break-all">{request.requestNumber}</h1>
        <StatusBadge status={request.status} />
      </div>

      <dl className="grid gap-4 rounded-md border p-4 sm:grid-cols-2">
        <Info label="Customer">{customer?.name || "Unknown"}</Info>
        <Info label="Contact">
          {customer?.phone || "No phone"}
          <br />
          {customer?.email}
        </Info>
        <Info label="Pickup address">
          {request.address}
          {request.areaId && `, ${request.areaId.name}, ${request.areaId.city}`}
        </Info>
        <Info label="Preferred pickup">
          {formatDate(request.preferredDate)}, {request.preferredSlot}
        </Info>
        <Info label="Scheduled pickup">
          {request.scheduledDate
            ? `${formatDate(request.scheduledDate)}, ${request.scheduledSlot}`
            : "Not scheduled yet"}
        </Info>
        <Info label="Customer instructions">{request.instructions || "None"}</Info>
      </dl>

      <ScheduleForm
        key={request._id}
        request={request}
        onSaved={(updated) =>
          setResult({
            id,
            request: {
              ...request,
              status: updated.status,
              scheduledDate: updated.scheduledDate,
              scheduledSlot: updated.scheduledSlot,
            },
          })
        }
      />

      <CollectionForm
        key={`collect-${request._id}`}
        request={request}
        onSaved={(updated) =>
          setResult({
            id,
            // Keep the customer and area details already on the page.
            request: { ...updated, customerId: request.customerId, areaId: request.areaId },
          })
        }
      />

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Waste to collect</h2>
        {request.items.map((item) => (
          <div key={item._id} className="rounded-md border p-4 break-words">
            <p className="font-medium">{item.categoryName}</p>
            <p>Estimated: {item.estimatedWeight} kg</p>
            {item.description && <p>{item.description}</p>}
            {item.image && (
              <a href={item.image} target="_blank" rel="noreferrer" className="underline">
                View waste image
              </a>
            )}
          </div>
        ))}
      </section>
    </main>
  );
}