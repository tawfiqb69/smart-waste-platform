"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { apiFetch } from "@/lib/api";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PICKUP_PATH = "/dashboard/request-pickup";
const GRID = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

export default function CategoryBrowser() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // The category shown in the modal, and whether the modal is open.
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    apiFetch("/api/categories")
      .then((result) => setCategories(result.data))
      .catch(() => setError("Could not load categories. Please try again."))
      .finally(() => setLoading(false));
  }, [reloadKey]);

  function retry() {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  function showDetails(category) {
    setSelected(category);
    setOpen(true);
  }

  // Grey placeholder boxes while loading.
  if (loading) {
    return (
      <div className={GRID}>
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-96 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-destructive">{error}</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <p className="text-center text-muted-foreground">
        No waste categories are available right now.
      </p>
    );
  }

  return (
    <>
      <div className={GRID}>
        {categories.map((category) => (
          <motion.article
            key={category._id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex h-full flex-col overflow-hidden rounded-xl border bg-card"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={category.image}
              alt={category.name}
              className="aspect-[4/3] w-full object-cover"
            />

            <div className="flex flex-1 flex-col gap-3 p-4">
              <h2 className="text-lg font-semibold break-words">{category.name}</h2>
              <p className="line-clamp-3 text-sm text-muted-foreground">
                {category.description}
              </p>

              {category.acceptedExamples?.length > 0 && (
                <p className="line-clamp-2 text-sm">
                  <span className="font-medium">Accepted: </span>
                  {category.acceptedExamples.join(", ")}
                </p>
              )}

              {category.pricePerKg != null && (
                <p className="text-lg font-bold text-primary">৳{category.pricePerKg} per kg</p>
              )}

              {/* mt-auto keeps the buttons at the bottom of every card */}
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                <Button variant="outline" onClick={() => showDetails(category)}>
                  View details
                </Button>
                <Link href={PICKUP_PATH} className={buttonVariants()}>
                  Request Pickup
                </Link>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>{selected.description}</DialogDescription>
              </DialogHeader>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selected.image}
                alt={selected.name}
                className="aspect-video w-full rounded-lg object-cover"
              />

              {selected.acceptedExamples?.length > 0 && (
                <div>
                  <h3 className="mb-1 font-medium">Accepted waste</h3>
                  <ul className="list-disc pl-5 text-sm">
                    {selected.acceptedExamples.map((example, index) => (
                      <li key={index}>{example}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.pricePerKg != null && (
                <p className="font-medium">
                  Collection price: ৳{selected.pricePerKg} per kg
                </p>
              )}

              <Link href={PICKUP_PATH} className={buttonVariants()}>
                Request Pickup
              </Link>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}