"use client";

import { useForm } from "react-hook-form";
import { apiFetch } from "@/lib/api";
import { areaSchema } from "@/lib/area-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELDS = [
  { name: "name", label: "Area name" },
  { name: "city", label: "City or district" },
  { name: "description", label: "Short description" },
];

// area is null when creating a new one.
export default function AreaForm({ area, onSaved }) {
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: area?.name || "",
      city: area?.city || "",
      description: area?.description || "",
      isActive: area?.isActive ?? true,
    },
  });

  async function onSubmit(values) {
    clearErrors();
    const result = areaSchema.safeParse(values);

    if (!result.success) {
      for (const issue of result.error.issues) {
        setError(issue.path[0], { message: issue.message });
      }
      return;
    }

    try {
      await apiFetch(area ? `/api/areas/${area._id}` : "/api/areas", {
        method: area ? "PUT" : "POST",
        body: JSON.stringify(result.data),
      });
      onSaved(area ? "Area updated" : "Area created");
    } catch (error) {
      setError("root", { message: error.message });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {FIELDS.map((field) => (
        <div key={field.name} className="space-y-1">
          <Label htmlFor={field.name}>{field.label}</Label>
          <Input id={field.name} {...register(field.name)} />
          {errors[field.name] && (
            <p className="text-sm text-destructive">{errors[field.name].message}</p>
          )}
        </div>
      ))}

      <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-primary" {...register("isActive")} /> Active
      </label>

      {errors.root && (
        <p className="text-sm text-destructive" role="alert">
          {errors.root.message}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Saving..." : "Save area"}
      </Button>
    </form>
  );
}