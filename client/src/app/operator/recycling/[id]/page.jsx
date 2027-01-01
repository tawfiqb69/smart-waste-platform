"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";
import ConfirmDialog from "@/components/confirm-dialog";
import RecyclingForm from "@/components/recycling-form";
import StatusBadge from "@/components/status-badge";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";

function BackLink() {
  return (
    <Link href="/operator/recycling" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to list
    </Link>
  );
}

export default function RecyclingDetailPage() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [centers, setCenters] = useState([]);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [completeError, setCompleteError] = useState("");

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

  // Keep the customer details, and update only what changed.
  function applyUpdate(updated) {
    setRequest((old) => ({ ...old, status: updated.status, items: updated.items }));
  }

  async function handleComplete() {
    setIsCompleting(true);
    setCompleteError("");
    try {
      const response = await apiFetch(`/api/requests/assigned/${id}/complete`, {
        method: "PATCH",
      });
      applyUpdate(response.data);
    } catch (err) {
      setCompleteError(err.message);
    }
    setIsCompleting(false);
    setConfirming(false);
  }

  if (error) {
    return (
      <main className="space-y-3">
        <BackLink />
        <p className="rounded-xl border bg-card p-4 text-destructive" role="alert">{error}</p>
      </main>
    );
  }

  if (!request) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading request">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const canRecord = request.status === "PAID" || request.status === "COMPLETED";
  const allProcessed = request.items.every((item) => item.processingStatus === "PROCESSED");

  return (
    <main className="space-y-4">
      <BackLink />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold break-all">{request.requestNumber}</h1>
        <StatusBadge status={request.status} />
      </div>

      {canRecord ? (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          {request.items.map((item) => (
            <RecyclingForm
              key={item._id}
              requestId={request._id}
              item={item}
              centers={centers}
              readOnly={request.status === "COMPLETED"}
              onSaved={applyUpdate}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border bg-card p-4 text-muted-foreground">
          Recycling can be recorded only after the customer has paid.
        </p>
      )}

      {request.status === "PAID" && (
        <div className="space-y-2 rounded-xl border bg-card p-4">
          <Button className="w-full sm:w-auto" onClick={() => setConfirming(true)} disabled={!allProcessed}>
            Mark as completed
          </Button>
          {!allProcessed && (
            <p className="text-sm text-muted-foreground">Process every category first.</p>
          )}
        </div>
      )}

      {completeError && <p className="text-destructive" role="alert">{completeError}</p>}
      {request.status === "COMPLETED" && (
        <p className="rounded-xl border border-success/30 bg-success/10 p-4 text-success" role="status">
          This request is completed.
        </p>
      )}

      <ConfirmDialog
        open={confirming}
        title="Complete this request?"
        description="Recycling records cannot be changed after this. Save your edits first."
        isBusy={isCompleting}
        onCancel={() => setConfirming(false)}
        onConfirm={handleComplete}
      />
    </main>
  );
}