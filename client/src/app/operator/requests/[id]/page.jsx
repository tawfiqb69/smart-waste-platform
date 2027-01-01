"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import StatusBadge from "@/components/status-badge";
import ScheduleForm from "@/components/schedule-form";
import CollectionForm from "@/components/collection-form";
import { Skeleton } from "@/components/skeleton";

function Info({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/operator/requests" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to assigned requests
    </Link>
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

  if (result?.id !== id) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading request">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-48" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  if (result.error) {
    return (
      <main className="space-y-3">
        <BackLink />
        <p className="rounded-xl border bg-card p-4 text-destructive" role="alert">{result.error}</p>
      </main>
    );
  }

  const { request } = result;
  const customer = request.customerId;

  return (
    <main className="space-y-4 text-sm">
      <BackLink />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold break-all">{request.requestNumber}</h1>
        <StatusBadge status={request.status} />
      </div>

      <dl className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <Info label="Customer">{customer?.name || "Unknown"}</Info>
        <Info label="Contact">
          {customer?.phone ? (
            <a href={`tel:${customer.phone}`} className="text-primary hover:underline">
              {customer.phone}
            </a>
          ) : (
            "No phone"
          )}
          <span className="block break-all">{customer?.email}</span>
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

      <section className="space-y-2">
        <h2 className="text-base font-semibold">Waste to collect</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {request.items.map((item) => (
            <div key={item._id} className="min-w-0 space-y-1 rounded-xl border bg-card p-4 break-words">
              <p className="font-semibold">{item.categoryName}</p>
              <p>Estimated: {item.estimatedWeight} kg</p>
              {item.description && <p className="text-muted-foreground">{item.description}</p>}
              {item.image && (
                <a href={item.image} target="_blank" rel="noreferrer" className="text-primary underline">
                  View waste image
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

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
    </main>
  );
}