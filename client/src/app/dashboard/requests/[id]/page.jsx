"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import ConfirmDialog from "@/components/confirm-dialog";
import StatusBadge from "@/components/status-badge";
import RecyclingSummary from "@/components/recycling-summary";
import { Button } from "@/components/ui/button";

const FLOW = ["REQUESTED", "APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"];
const CANCELLABLE = ["REQUESTED", "APPROVED", "SCHEDULED"];
const CARD = "min-w-0 rounded-xl border bg-card p-4 sm:p-5";

function Info({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  );
}

function Timeline({ request }) {
  const isStopped = ["REJECTED", "CANCELLED"].includes(request.status);
  const upcoming = isStopped ? [] : FLOW.slice(FLOW.indexOf(request.status) + 1);
  const steps = [...request.statusHistory, ...upcoming.map((status) => ({ status }))];

  return (
    <ol>
      {steps.map((step, index) => {
        const isStop = ["REJECTED", "CANCELLED"].includes(step.status);
        const dot = !step.at
          ? "border-input bg-card"
          : isStop
            ? "border-destructive bg-destructive text-white"
            : "border-success bg-success text-success-foreground";

        return (
          <li key={`${step.status}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
            {index < steps.length - 1 && (
              <span aria-hidden="true" className="absolute top-6 bottom-0 left-3 w-px bg-input" />
            )}
            <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${dot}`}>
              {step.at && !isStop && <Check className="size-3.5" />}
            </span>
            <div className={step.at ? "" : "text-muted-foreground"}>
              <p className={step.at ? "font-medium" : ""}>{step.status.replaceAll("_", " ")}</p>
              <p className="text-xs text-muted-foreground">{step.at ? formatDate(step.at) : "Not yet"}</p>
            </div>
          </li>
        );
      })}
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

  if (!result) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 max-w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }
  if (result.error) {
    return <p className="text-destructive" role="alert">{result.error}</p>;
  }

  const { request } = result;
  const operator = request.operatorId;
  const canPay = request.status === "AWAITING_PAYMENT" && request.paymentStatus !== "PAID";

  return (
    <main className="space-y-4 text-sm">
      <Link href="/dashboard/requests" className="inline-flex items-center gap-1 font-medium text-primary">
        <ArrowLeft className="size-4" />
        Back to my requests
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold break-all">{request.requestNumber}</h1>
          <StatusBadge status={request.status} />
        </div>
        {CANCELLABLE.includes(request.status) && (
          <Button variant="outline" onClick={() => setConfirming(true)}>
            Cancel request
          </Button>
        )}
      </div>

      {message && <p role="status" className="rounded-xl border bg-muted/50 p-3">{message}</p>}
      {request.paymentStatus === "FAILED" && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-destructive">
          Your last payment session expired. You can pay again.
        </p>
      )}

      {/* Fees and payment */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 sm:p-5 ${
          canPay ? "border-primary/40 bg-primary/5" : "bg-card"
        }`}
      >
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          <Info label="Estimated fee">{formatMoney(request.estimatedFee)}</Info>
          <Info label="Final fee">
            <span className="text-lg font-bold text-primary">{formatMoney(request.finalFee)}</span>
          </Info>
          <Info label="Payment status"><StatusBadge status={request.paymentStatus} /></Info>
        </dl>
        {canPay && (
          <Button size="lg" onClick={handlePay} disabled={isPaying}>
            {isPaying ? "Opening payment..." : `Pay Now ${formatMoney(request.finalFee)}`}
          </Button>
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <section className={CARD}>
            <h2 className="mb-4 text-lg font-semibold">Pickup details</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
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
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Waste and recycling summary</h2>
            <RecyclingSummary request={request} />
            {request.items.map((item) => (
              <div key={item._id} className={`${CARD} space-y-2`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold break-words">{item.categoryName}</p>
                  <p className="text-muted-foreground">৳{item.pricePerKg} per kg</p>
                </div>
                <dl className="grid grid-cols-2 gap-4">
                  <Info label="Estimated weight">{item.estimatedWeight} kg</Info>
                  <Info label="Actual weight">
                    {item.actualWeight != null ? `${item.actualWeight} kg` : "Not recorded"}
                  </Info>
                </dl>
                {item.description && <p className="break-words">{item.description}</p>}
                {item.image && (
                  <a href={item.image} target="_blank" rel="noreferrer" className="inline-block underline">
                    View waste image
                  </a>
                )}
                {request.status === "COMPLETED" ? (
                  <p className="border-t pt-2 break-words">
                    Recyclable: {item.recyclableWeight} kg · Non-recyclable: {item.nonRecyclableWeight} kg
                    {item.recyclingCenterId && ` · ${item.recyclingCenterId.name}`}
                    {item.processingNotes && ` · ${item.processingNotes}`}
                  </p>
                ) : (
                  <p className="border-t pt-2 text-muted-foreground">
                    Recycling details appear after completion
                  </p>
                )}
              </div>
            ))}
          </section>
        </div>

        <section className={CARD}>
          <h2 className="mb-4 text-lg font-semibold">Progress</h2>
          <Timeline request={request} />
        </section>
      </div>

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