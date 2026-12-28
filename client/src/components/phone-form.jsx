"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { registerSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import FormField from "@/components/form-field";

// Shown to users who have no phone number (Google login).
export default function PhoneForm() {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const result = registerSchema.pick({ phone: true }).safeParse({ phone });
    if (!result.success) return setError(result.error.issues[0].message);

    setError("");
    setIsSaving(true);
    // The session refreshes by itself after this, and the pickup form appears.
    const { error: saveError } = await authClient.updateUser({ phone: result.data.phone });
    if (saveError) setError(saveError.message || "Could not save the phone number");
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-sm space-y-4">
      <p className="text-sm text-muted-foreground">
        Add your phone number before requesting a pickup.
      </p>
      <FormField
        label="Phone number"
        name="phone"
        placeholder="01XXXXXXXXX"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={error ? { message: error } : undefined}
      />
      <Button type="submit" disabled={isSaving}>
        {isSaving ? "Saving..." : "Save phone number"}
      </Button>
    </form>
  );
}