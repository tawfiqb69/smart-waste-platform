"use client";

import { useId, useState } from "react";
import { apiFetch } from "@/lib/api";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024;

// value is the image URL. onChange receives the new URL.
export default function ImageUpload({ label = "Image", value, onChange, onUploadingChange }) {
  const id = useId();
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleFileChange(event) {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;

    setErrorMessage("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMessage("Only JPG, PNG and WEBP images are allowed");
    } else if (file.size > MAX_SIZE) {
      setErrorMessage("Image must be 2 MB or smaller");
    } else {
      setIsUploading(true);
      onUploadingChange?.(true);
      try {
        const formData = new FormData();
        formData.append("image", file);

        const result = await apiFetch("/api/uploads", {
          method: "POST",
          body: formData,
        });
        onChange(result.data.url);
      } catch (error) {
        setErrorMessage(error.message);
      }
      setIsUploading(false);
      onUploadingChange?.(false);
    }

    // Lets the user pick the same file again.
    input.value = "";
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>

      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="Uploaded preview" className="size-32 rounded-md border object-cover" />
      )}

      <input
        id={id}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        onChange={handleFileChange}
        disabled={isUploading}
        className="block w-full rounded-lg border border-dashed border-input bg-card p-2 text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:font-medium file:text-secondary-foreground disabled:opacity-60"
      />

      {isUploading && (
  <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
    <span className="size-3 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden="true" />
    Uploading...
  </p>
)}
      {errorMessage && (
        <p className="text-sm text-destructive" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}