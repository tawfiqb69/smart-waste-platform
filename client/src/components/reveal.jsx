"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { buttonVariants } from "@/components/ui/button";

const GRID = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

export default function HomeCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/categories")
      .then((result) => setCategories(result.data))
      .catch(() => setError("Could not load categories. Please refresh the page."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={GRID}>
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-80 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (error) return <p className="text-center text-destructive">{error}</p>;

  if (categories.length === 0) {
    return <p className="text-center text-muted-foreground">No categories yet.</p>;
  }

  return (
    <div className={GRID}>
      {categories.map((category) => (
        <article
          key={category._id}
          className="flex h-full flex-col overflow-hidden rounded-xl border bg-card"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={category.image}
            alt={category.name}
            className="aspect-[4/3] w-full object-cover"
          />

          <div className="flex flex-1 flex-col gap-3 p-4">
            <h3 className="text-lg font-semibold break-words">{category.name}</h3>
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {category.description}
            </p>
            <Link
              href="/waste-categories"
              className={buttonVariants({ variant: "outline", className: "mt-auto" })}
            >
              Learn More
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}