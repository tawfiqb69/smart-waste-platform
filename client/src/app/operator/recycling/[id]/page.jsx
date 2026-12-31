"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import ConfirmDialog from "@/components/confirm-dialog";
import RecyclingForm from "@/components/recycling-form";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";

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

  if (error) return <p className="text-destructive" role="alert">{error}</p>;
  if (!request) return <div className="h-48 animate-pulse rounded-md bg-muted" />;

  const canRecord = request.status === "PAID" || request.status === "COMPLETED";
  const allProcessed = request.items.every((item) => item.processingStatus === "PROCESSED");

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
            onSaved={applyUpdate}
          />
        ))
      ) : (
        <p className="text-muted-foreground">
          Recycling can be recorded only after the customer has paid.
        </p>
      )}

      {request.status === "PAID" && (
        <div className="space-y-2">
          <Button onClick={() => setConfirming(true)} disabled={!allProcessed}>
            Mark as completed
          </Button>
          {!allProcessed && (
            <p className="text-sm text-muted-foreground">Process every category first.</p>
          )}
        </div>
      )}

      {completeError && <p className="text-destructive" role="alert">{completeError}</p>}
      {request.status === "COMPLETED" && (
        <p className="text-emerald-600" role="status">This request is completed.</p>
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