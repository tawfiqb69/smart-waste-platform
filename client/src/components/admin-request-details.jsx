"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import StatusBadge from "@/components/status-badge";
import RecyclingSummary from "@/components/recycling-summary";
import AdminRequestActions from "@/components/admin-request-actions";

function Info({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

export default function AdminRequestDetails({ requestId }) {
  const [result, setResult] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;

    apiFetch(`/api/requests/${encodeURIComponent(requestId)}`)
      .then((response) => {
        if (!ignore) setResult({ request: response.data });
      })
      .catch((error) => {
        if (!ignore) setResult({ error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [requestId, reloadCount]);

  if (!result) return <div className="h-48 animate-pulse rounded-xl bg-muted" role="status" aria-label="Loading request" />;
  if (result.error) {
    return <p className="text-destructive" role="alert">{result.error}</p>;
  }

  const { request } = result;
  const customer = request.customerId;
  const operator = request.operatorId;

  return (
    <div className="min-w-0 space-y-4 text-sm">
      <div className="space-y-2">
        <p className="font-bold break-all">{request.requestNumber}</p>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} />
          <span className="text-muted-foreground">Payment:</span>
          <StatusBadge status={request.paymentStatus} />
        </div>
      </div>

      <dl className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <Info label="Customer">{customer?.name || "Unknown"}</Info>
        <Info label="Contact">
          {customer?.phone || "No phone"}
          <br />
          <span className="break-all">{customer?.email}</span>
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
        <Info label="Assigned operator">
          {operator ? `${operator.name} (${operator.phone || "no phone"})` : "Not assigned yet"}
        </Info>
        <Info label="Estimated fee">{formatMoney(request.estimatedFee)}</Info>
        <Info label="Final fee">{formatMoney(request.finalFee)}</Info>
        <Info label="Customer instructions">{request.instructions || "None"}</Info>
        <Info label="Collection notes">{request.collectionNotes || "None"}</Info>
        {request.rejectionReason && (
          <Info label="Rejection reason">{request.rejectionReason}</Info>
        )}
        {request.proofImage && (
          <Info label="Collection proof">
            <a href={request.proofImage} target="_blank" rel="noreferrer" className="text-primary underline">
              View image
            </a>
          </Info>
        )}
      </dl>

      <section className="space-y-2">
        <h3 className="font-bold">Waste and recycling</h3>
        <RecyclingSummary request={request} />
        {request.items.map((item) => (
          <div key={item._id} className="space-y-1 rounded-xl border bg-card p-4 break-words">
            <p className="font-semibold">{item.categoryName}</p>
            <p>
              Estimated: {item.estimatedWeight} kg · Actual:{" "}
              {item.actualWeight != null ? `${item.actualWeight} kg` : "Not recorded"}
            </p>
            <p>Price: ৳{item.pricePerKg} per kg</p>
            {item.description && <p>{item.description}</p>}
            {item.image && (
              <a href={item.image} target="_blank" rel="noreferrer" className="text-primary underline">
                View waste image
              </a>
            )}
            {request.status === "COMPLETED" ? (
              <p>
                Recyclable: {item.recyclableWeight} kg · Non-recyclable: {item.nonRecyclableWeight} kg
                {item.recyclingCenterId && ` · ${item.recyclingCenterId.name}`}
                {item.processingNotes && ` · ${item.processingNotes}`}
              </p>
            ) : (
              <p className="text-muted-foreground">Recycling details appear after completion</p>
            )}
          </div>
        ))}
      </section>

      <AdminRequestActions request={request} onChanged={() => setReloadCount((count) => count + 1)} />

      <section className="space-y-2">
        <h3 className="font-bold">History</h3>
        <ol className="ml-1 space-y-3 border-l pl-4">
          {request.statusHistory.map((step, index) => (
            <li key={index}>
              <p className="font-medium">{step.status.replaceAll("_", " ")}</p>
              <p className="text-muted-foreground">{formatDate(step.at)}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}