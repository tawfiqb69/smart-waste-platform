"use client";

import { useForm } from "react-hook-form";
import { apiFetch } from "@/lib/api";
import { registerSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CREATE_FIELDS = [
  { name: "name", label: "Full name" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone number", type: "tel" },
  { name: "password", label: "Temporary password", type: "password" },
];
const EDIT_FIELDS = CREATE_FIELDS.filter((f) => f.name === "name" || f.name === "phone");

// operator is null when creating a new one.
export default function OperatorForm({ operator, onSaved }) {
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: operator?.name || "",
      email: "",
      phone: operator?.phone || "",
      password: "",
      isActive: operator?.isActive ?? true,
    },
  });

  async function onSubmit(values) {
    clearErrors();
    const schema = operator ? registerSchema.pick({ name: true, phone: true }) : registerSchema;
    const result = schema.safeParse(values);

    if (!result.success) {
      for (const issue of result.error.issues) {
        setError(issue.path[0], { message: issue.message });
      }
      return;
    }

    try {
      if (operator) {
        await apiFetch(`/api/operators/${operator._id}`, {
          method: "PUT",
          body: JSON.stringify({ ...result.data, isActive: values.isActive }),
        });
      } else {
        // This one goes to our Next.js route, not to Express.
        const response = await fetch("/api/operators", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(result.data),
        });
        const reply = await response.json().catch(() => null);
        if (!response.ok) throw new Error(reply?.message || "Request failed");
      }
      onSaved(operator ? "Operator updated" : "Operator created");
    } catch (error) {
      setError("root", { message: error.message });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {(operator ? EDIT_FIELDS : CREATE_FIELDS).map((field) => (
        <div key={field.name} className="space-y-1">
          <Label htmlFor={field.name}>{field.label}</Label>
          <Input
            id={field.name}
            type={field.type || "text"}
            autoComplete={field.type === "password" ? "new-password" : "off"}
            {...register(field.name)}
          />
          {errors[field.name] && (
            <p className="text-sm text-destructive">{errors[field.name].message}</p>
          )}
        </div>
      ))}

      {operator && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-primary" {...register("isActive")} /> Active
        </label>
      )}

      {errors.root && (
        <p className="text-sm text-destructive" role="alert">
          {errors.root.message}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Saving..." : "Save operator"}
      </Button>
    </form>
  );
}