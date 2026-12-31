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
      <section className="space-y-1 rounded-md border p-4 break-words">
        <h2 className="text-lg font-semibold">Collection record</h2>
        <p>Collected on: {formatDate(request.collectedAt)}</p>
        {request.items.map((item) => (
          <p key={item._id}>
            {item.categoryName}: {item.actualWeight} kg
          </p>
        ))}
        <p className="font-medium">Final fee: {formatMoney(request.finalFee)}</p>
        <p>Notes: {request.collectionNotes || "None"}</p>
        {request.proofImage && (
          <a href={request.proofImage} target="_blank" rel="noreferrer" className="underline">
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
    <form onSubmit={handleSubmit} className="space-y-3 rounded-md border p-4">
      <h2 className="text-lg font-semibold">Record collection</h2>

      {request.items.map((item) => (
        <div key={item._id} className="space-y-1">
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
        </div>
      ))}

      <div className="space-y-1">
        <Label htmlFor="collection-notes">Notes (optional)</Label>
        <textarea
          id="collection-notes"
          className="w-full rounded-md border bg-background px-2 py-1.5"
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

      <Button type="submit" disabled={isSaving || isUploading}>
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