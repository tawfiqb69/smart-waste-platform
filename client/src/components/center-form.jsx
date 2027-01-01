"use client";

import { useForm } from "react-hook-form";
import { apiFetch } from "@/lib/api";
import { centerSchema } from "@/lib/center-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELDS = [
  { name: "name", label: "Centre name" },
  { name: "address", label: "Address" },
];

// center is null when creating a new one.
export default function CenterForm({ center, onSaved }) {
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: center?.name || "",
      address: center?.address || "",
      isActive: center?.isActive ?? true,
    },
  });

  async function onSubmit(values) {
    clearErrors();
    const result = centerSchema.safeParse(values);

    if (!result.success) {
      for (const issue of result.error.issues) {
        setError(issue.path[0], { message: issue.message });
      }
      return;
    }

    try {
      await apiFetch(center ? `/api/recycling-centers/${center._id}` : "/api/recycling-centers", {
        method: center ? "PUT" : "POST",
        body: JSON.stringify(result.data),
      });
      onSaved(center ? "Centre updated" : "Centre created");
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
        {isSubmitting ? "Saving..." : "Save centre"}
      </Button>
    </form>
  );
}