"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import ConfirmDialog from "@/components/confirm-dialog";
import ImageUpload from "@/components/image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function CollectionForm({ request, onSaved }) {
  const [weights, setWeights] = useState({});
  const [notes, setNotes] = useState("");
  const [proofImage, setProofImage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Already collected: show what was recorded.
  if (request.collectedAt) {
    return (
      <section className="space-y-3 rounded-xl border bg-card p-4 break-words">
        <div>
          <h2 className="text-base font-semibold">Collection record</h2>
          <p className="text-muted-foreground">Collected on {formatDate(request.collectedAt)}</p>
        </div>

        <ul className="divide-y">
          {request.items.map((item) => (
            <li key={item._id} className="flex justify-between gap-3 py-2">
              <span className="min-w-0">{item.categoryName}</span>
              <span className="shrink-0 font-medium">{item.actualWeight} kg</span>
            </li>
          ))}
        </ul>

        <p className="flex justify-between gap-3 border-t pt-3 text-base font-semibold">
          <span>Final fee</span>
          <span>{formatMoney(request.finalFee)}</span>
        </p>
        <p>Notes: {request.collectionNotes || "None"}</p>
        {request.proofImage && (
          <a href={request.proofImage} target="_blank" rel="noreferrer" className="text-primary underline">
            View proof image
          </a>
        )}
      </section>
    );
  }

  if (request.status !== "SCHEDULED") return null;

  function handleSubmit(event) {
    event.preventDefault();
    const total = request.items.reduce((sum, item) => sum + Number(weights[item._id]), 0);
    if (total <= 0) {
      setMessage("Total weight must be above 0 kg");
      return;
    }
    setMessage("");
    setConfirming(true);
  }

  async function save() {
    setIsSaving(true);
    try {
      const response = await apiFetch(`/api/requests/assigned/${request._id}/collect`, {
        method: "PATCH",
        body: JSON.stringify({
          items: request.items.map((item) => ({
            itemId: item._id,
            actualWeight: Number(weights[item._id]),
          })),
          notes,
          proofImage,
        }),
      });
      onSaved(response.data);
    } catch (error) {
      setMessage(error.message);
    }
    setIsSaving(false);
    setConfirming(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">Record collection</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        {request.items.map((item) => (
          <div key={item._id} className="min-w-0 space-y-1">
            <Label htmlFor={item._id}>{item.categoryName}: actual weight (kg)</Label>
            <Input
              id={item._id}
              type="number"
              min="0"
              max="5000"
              step="0.01"
              required
              value={weights[item._id] ?? ""}
              onChange={(event) => setWeights({ ...weights, [item._id]: event.target.value })}
            />
            <p className="text-xs text-muted-foreground">Estimated: {item.estimatedWeight} kg</p>
          </div>
        ))}
      </div>

      <div className="space-y-1">
        <Label htmlFor="collection-notes">Notes (optional)</Label>
        <textarea
          id="collection-notes"
          className="w-full rounded-lg border bg-background px-3 py-2"
          rows={3}
          maxLength={500}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>

      <ImageUpload
        label="Collection proof (optional)"
        value={proofImage}
        onChange={setProofImage}
        onUploadingChange={setIsUploading}
      />
      {proofImage && (
        <Button type="button" variant="outline" onClick={() => setProofImage("")}>
          Remove image
        </Button>
      )}

      {message && <p className="text-destructive" role="alert">{message}</p>}

      <Button type="submit" className="w-full sm:w-auto" disabled={isSaving || isUploading}>
        {isSaving ? "Saving..." : "Submit collection"}
      </Button>

      <ConfirmDialog
        open={confirming}
        title="Submit these weights?"
        description="The final fee will be calculated. You cannot change the weights afterwards."
        isBusy={isSaving}
        onCancel={() => setConfirming(false)}
        onConfirm={save}
      />
    </form>
  );
}