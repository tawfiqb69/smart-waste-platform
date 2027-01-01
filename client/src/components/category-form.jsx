"use client";

import { useForm, useWatch } from "react-hook-form";
import { apiFetch } from "@/lib/api";
import { categorySchema } from "@/lib/category-schema";
import ImageUpload from "@/components/image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// category is null when creating a new one.
export default function CategoryForm({ category, onSaved }) {
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: category?.name || "",
      description: category?.description || "",
      image: category?.image || "",
      pricePerKg: category?.pricePerKg || "",
      acceptedExamples: category?.acceptedExamples?.join(", ") || "",
      isActive: category?.isActive ?? true,
    },
  });

  const image = useWatch({ control, name: "image" });

  async function onSubmit(values) {
    clearErrors();
    const result = categorySchema.safeParse(values);

    if (!result.success) {
      for (const issue of result.error.issues) {
        setError(issue.path[0], { message: issue.message });
      }
      return;
    }

    try {
      await apiFetch(category ? `/api/categories/${category._id}` : "/api/categories", {
        method: category ? "PUT" : "POST",
        body: JSON.stringify(result.data),
      });
      onSaved(category ? "Category updated" : "Category created");
    } catch (error) {
      setError("root", { message: error.message });
    }
  }

  function errorText(field) {
    return errors[field] && <p className="text-sm text-destructive">{errors[field].message}</p>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="name">Category name</Label>
        <Input id="name" {...register("name")} />
        {errorText("name")}
      </div>

      <div className="space-y-1">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          rows={3}
          className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          {...register("description")}
        />
        {errorText("description")}
      </div>

      <div className="space-y-1">
        <Label htmlFor="pricePerKg">Price per kg (BDT)</Label>
        <Input id="pricePerKg" type="number" step="0.01" {...register("pricePerKg")} />
        {errorText("pricePerKg")}
      </div>

      <div className="space-y-1">
        <Label htmlFor="acceptedExamples">Accepted waste examples (comma separated)</Label>
        <Input id="acceptedExamples" {...register("acceptedExamples")} />
        {errorText("acceptedExamples")}
      </div>

      <div className="space-y-1">
        <ImageUpload
          label="Category image"
          value={image}
          onChange={(url) => {
            setValue("image", url);
            clearErrors("image");
          }}
        />
        {errorText("image")}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-primary" {...register("isActive")} /> Active
      </label>

      {errors.root && (
        <p className="text-sm text-destructive" role="alert">
          {errors.root.message}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Saving..." : "Save category"}
      </Button>
    </form>
  );
}