"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { recyclingSchema } from "@/lib/recycling-schema";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Form for one waste category.
export default function RecyclingForm({ requestId, item, centers, readOnly, onSaved }) {
  const [values, setValues] = useState({
    recyclableWeight: String(item.recyclableWeight ?? ""),
    nonRecyclableWeight: String(item.nonRecyclableWeight ?? ""),
    recyclingCenterId: item.recyclingCenterId || "",
    processingNotes: item.processingNotes || "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // The saved center may be inactive now, so it is not in the active list.
  const savedIsMissing =
    item.recyclingCenterId && !centers.some((center) => center._id === item.recyclingCenterId);

  function change(name, value) {
    setValues({ ...values, [name]: value });
    setError("");
    setMessage("");
  }

  // An empty box must stay empty, not become 0.
  const toNumber = (text) => (text.trim() === "" ? undefined : Number(text));

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const parsed = recyclingSchema.safeParse({
      ...values,
      recyclableWeight: toNumber(values.recyclableWeight),
      nonRecyclableWeight: toNumber(values.nonRecyclableWeight),
    });
    if (!parsed.success) return setError(parsed.error.issues[0].message);

    const { recyclableWeight, nonRecyclableWeight } = parsed.data;
    const total = Math.round(recyclableWeight * 100) + Math.round(nonRecyclableWeight * 100);
    if (total !== Math.round(item.actualWeight * 100)) {
      return setError(`Recyclable + non-recyclable must equal ${item.actualWeight} kg`);
    }

    setSaving(true);
    try {
      const response = await apiFetch(
        `/api/requests/assigned/${requestId}/items/${item._id}/recycling`,
        { method: "PATCH", body: JSON.stringify(parsed.data) },
      );
      setMessage("Saved");
      onSaved(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold break-words">{item.categoryName}</h2>
        <StatusBadge status={item.processingStatus} />
      </div>
      <p className="text-sm text-muted-foreground">Collected: {item.actualWeight} kg</p>

      <fieldset disabled={readOnly || saving} className="min-w-0 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor={`recyclable-${item._id}`}>Recyclable (kg)</Label>
            <Input
              id={`recyclable-${item._id}`}
              type="number"
              min="0"
              step="0.01"
              value={values.recyclableWeight}
              onChange={(event) => change("recyclableWeight", event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`non-recyclable-${item._id}`}>Non-recyclable (kg)</Label>
            <Input
              id={`non-recyclable-${item._id}`}
              type="number"
              min="0"
              step="0.01"
              value={values.nonRecyclableWeight}
              onChange={(event) => change("nonRecyclableWeight", event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor={`center-${item._id}`}>Recycling center (optional)</Label>
          <select
            id={`center-${item._id}`}
            className="select-field w-full"
            value={values.recyclingCenterId}
            onChange={(event) => change("recyclingCenterId", event.target.value)}
          >
            <option value="">None</option>
            {savedIsMissing && (
              <option value={item.recyclingCenterId}>Saved center (inactive)</option>
            )}
            {centers.map((center) => (
              <option key={center._id} value={center._id}>
                {center.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label htmlFor={`notes-${item._id}`}>Processing notes (optional)</Label>
          <textarea
            id={`notes-${item._id}`}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            rows={3}
            maxLength={500}
            value={values.processingNotes}
            onChange={(event) => change("processingNotes", event.target.value)}
          />
        </div>
      </fieldset>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {message && <p className="text-sm text-success" role="status">{message}</p>}

      {!readOnly && (
        <Button type="submit" className="w-full sm:w-auto" disabled={saving}>
          {saving ? "Saving..." : item.processingStatus === "PROCESSED" ? "Update" : "Save"}
        </Button>
      )}
    </form>
  );
}