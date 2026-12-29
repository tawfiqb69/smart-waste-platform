"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SLOTS = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];

export default function ScheduleForm({ request, onSaved }) {
  // Today's date in Bangladesh, as YYYY-MM-DD.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const preferred = request.preferredDate.slice(0, 10);

  // Start with the customer's choice, unless that date has passed.
  const [date, setDate] = useState(preferred >= today ? preferred : "");
  const [slot, setSlot] = useState(request.preferredSlot);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    try {
      const response = await apiFetch(`/api/requests/assigned/${request._id}/schedule`, {
        method: "PATCH",
        body: JSON.stringify({ date, slot }),
      });
      setMessage("Pickup scheduled");
      onSaved(response.data);
    } catch (error) {
      setMessage(error.message);
    }
    setIsSaving(false);
  }

  if (request.status !== "APPROVED") {
    return message ? <p role="status">{message}</p> : null;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-md border p-4">
      <h2 className="text-lg font-semibold">Confirm pickup schedule</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="pickup-date">Pickup date</Label>
          <Input
            id="pickup-date"
            type="date"
            min={today}
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="pickup-slot">Time slot</Label>
          <select
            id="pickup-slot"
            className="w-full rounded-md border bg-background px-2 py-1.5"
            required
            value={slot}
            onChange={(event) => setSlot(event.target.value)}
          >
            {SLOTS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      {message && <p role="status">{message}</p>}

      <Button type="submit" disabled={isSaving}>
        {isSaving ? "Saving..." : "Save schedule"}
      </Button>
    </form>
  );
}