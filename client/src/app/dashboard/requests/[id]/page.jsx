"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import ConfirmDialog from "@/components/confirm-dialog";
import StatusBadge from "@/components/status-badge";
import RecyclingSummary from "@/components/recycling-summary";
import { Button } from "@/components/ui/button";

const FLOW = ["REQUESTED", "APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"];
const CANCELLABLE = ["REQUESTED", "APPROVED", "SCHEDULED"];

function Info({ label, children }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

function Timeline({ request }) {
  const isStopped = ["REJECTED", "CANCELLED"].includes(request.status);
  const upcoming = isStopped ? [] : FLOW.slice(FLOW.indexOf(request.status) + 1);
  const steps = [...request.statusHistory, ...upcoming.map((status) => ({ status }))];

  return (
    <ol className="space-y-3 border-l pl-4">
      {steps.map((step, index) => (
        <li key={`${step.status}-${index}`} className={step.at ? "" : "text-muted-foreground"}>
          <p className={step.at ? "font-medium" : ""}>{step.status.replaceAll("_", " ")}</p>
          <p className="text-xs">{step.at ? formatDate(step.at) : "Not yet"}</p>
        </li>
      ))}
    </ol>
  );
}

export default function RequestDetailsPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  // Re-enable the button if the user comes back from Stripe with "Back".
  useEffect(() => {
    const reset = () => setIsPaying(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    async function load() {
      let response = await apiFetch(`/api/requests/${id}`);

      // An unfinished payment is checked with Stripe again.
      if (response.data.paymentStatus === "PENDING") {
        try {
          const sync = await apiFetch("/api/payments/sync", {
            method: "POST",
            body: JSON.stringify({ requestId: id }),
          });
          if (sync.data.changed) response = await apiFetch(`/api/requests/${id}`);
        } catch {
          // Temporary problem: show the saved data and check next time.
        }
      }

      if (!ignore) setResult({ request: response.data });
    }

    load().catch((error) => {
      if (!ignore) setResult({ error: error.message });
    });

    return () => {
      ignore = true;
    };
  }, [id, reloadCount]);

  async function handlePay() {
    setIsPaying(true);
    setMessage("");
    try {
      const response = await apiFetch("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ requestId: id }),
      });
      window.location.assign(response.data.url); // go to Stripe
    } catch (error) {
      setMessage(error.message);
      setIsPaying(false);
      setReloadCount(reloadCount + 1); // the status may have changed
    }
  }

  async function handleCancel() {
    setIsCancelling(true);
    try {
      await apiFetch(`/api/requests/${id}/cancel`, { method: "PATCH" });
      setMessage("Request cancelled");
    } catch (error) {
      setMessage(error.message);
    }
    setIsCancelling(false);
    setConfirming(false);
    setReloadCount(reloadCount + 1);
  }

  if (!result) return <div className="h-64 animate-pulse rounded-md bg-muted" />;
  if (result.error) {
    return <p className="text-destructive" role="alert">{result.error}</p>;
  }

  const { request } = result;
  const operator = request.operatorId;

  return (
    <main className="space-y-6 text-sm">
      <Link href="/dashboard/requests" className="underline">
        Back to my requests
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold break-all">{request.requestNumber}</h1>
        {request.status === "AWAITING_PAYMENT" && request.paymentStatus !== "PAID" && (
          <Button onClick={handlePay} disabled={isPaying}>
            {isPaying ? "Opening payment..." : `Pay Now ${formatMoney(request.finalFee)}`}
          </Button>
        )}
        {CANCELLABLE.includes(request.status) && (
          <Button variant="outline" onClick={() => setConfirming(true)}>
            Cancel request
          </Button>
        )}
      </div>

      {message && <p role="status">{message}</p>}
      {request.paymentStatus === "FAILED" && (
        <p className="text-destructive">Your last payment session expired. You can pay again.</p>
      )}

      <dl className="grid gap-4 rounded-md border p-4 sm:grid-cols-2">
        <Info label="Collection status"><StatusBadge status={request.status} /></Info>
        <Info label="Payment status"><StatusBadge status={request.paymentStatus} /></Info>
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
        <Info label="Your instructions">{request.instructions || "None"}</Info>
        <Info label="Collection notes">{request.collectionNotes || "None"}</Info>
        {request.rejectionReason && (
          <Info label="Rejection reason">{request.rejectionReason}</Info>
        )}
        {request.proofImage && (
          <Info label="Collection proof">
            <a href={request.proofImage} target="_blank" rel="noreferrer" className="underline">
              View image
            </a>
          </Info>
        )}
      </dl>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Waste and recycling summary</h2>
        <RecyclingSummary request={request} />
        {request.items.map((item) => (
          <div key={item._id} className="rounded-md border p-4">
            <p className="font-medium">{item.categoryName}</p>
            <p>
              Estimated: {item.estimatedWeight} kg · Actual:{" "}
              {item.actualWeight != null ? `${item.actualWeight} kg` : "Not recorded"}
            </p>
            <p>Price: ৳{item.pricePerKg} per kg</p>
            {item.description && <p className="break-words">{item.description}</p>}
            {item.image && (
              <a href={item.image} target="_blank" rel="noreferrer" className="underline">
                View waste image
              </a>
            )}
            {request.status === "COMPLETED" ? (
              <p className="break-words">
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

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Progress</h2>
        <Timeline request={request} />
      </section>

      <ConfirmDialog
        open={confirming}
        title="Cancel this request?"
        description="Confirm to cancel the pickup request. This cannot be undone."
        isBusy={isCancelling}
        onCancel={() => setConfirming(false)}
        onConfirm={handleCancel}
      />
    </main>
  );
}