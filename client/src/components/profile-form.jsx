"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { profileSchema } from "@/lib/validations";
import FormField from "@/components/form-field";
import ImageUpload from "@/components/image-upload";
import { Button } from "@/components/ui/button";

// Waits for the session, then shows the form with the current values.
export default function ProfileForm() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <div className="h-64 max-w-md animate-pulse rounded-md bg-muted" />;
  if (!session) return <p className="text-muted-foreground">Please log in again.</p>;

  return <ProfileFields user={session.user} />;
}

function ProfileFields({ user }) {
  const [form, setForm] = useState({
    name: user.name || "",
    phone: user.phone || "",
    image: user.image || "",
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isSaving, setIsSaving] = useState(false);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setMessage({ type: "", text: "" });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    const result = profileSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors = {};
      for (const issue of result.error.issues) {
        fieldErrors[issue.path[0]] = { message: issue.message };
      }
      return setErrors(fieldErrors);
    }

    setErrors({});
    setIsSaving(true);

    const changes = { ...result.data };
    // Send the photo only if it changed (a Google photo stays as it is).
    if (form.image !== (user.image || "")) changes.image = form.image;

    const { error } = await authClient.updateUser(changes);
    setMessage(
      error
        ? { type: "error", text: error.message || "Could not update the profile" }
        : { type: "success", text: "Profile updated" },
    );
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-4">
      <div>
        <p className="text-sm font-medium">Email</p>
        <p className="text-sm text-muted-foreground break-all">{user.email}</p>
      </div>

      <FormField
        label="Full name"
        name="name"
        value={form.name}
        onChange={(e) => setField("name", e.target.value)}
        error={errors.name}
      />
      <FormField
        label="Phone number"
        name="phone"
        placeholder="01XXXXXXXXX"
        value={form.phone}
        onChange={(e) => setField("phone", e.target.value)}
        error={errors.phone}
      />
      <ImageUpload
        label="Profile photo (optional)"
        value={form.image}
        onChange={(url) => setField("image", url)}
      />

      {message.text && (
        <p
          className={message.type === "error" ? "text-sm text-destructive" : "text-sm text-emerald-600"}
          role="status"
        >
          {message.text}
        </p>
      )}

      <Button type="submit" disabled={isSaving}>
        {isSaving ? "Saving..." : "Save changes"}
      </Button>
    </form>
  );
}