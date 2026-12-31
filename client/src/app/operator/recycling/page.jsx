"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import Pagination from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RecyclingPage() {
  const [query, setQuery] = useState({ page: 1, search: "", sort: "earliest" });
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);

  // Only paid requests are waiting for recycling.
  const url = `/api/requests/assigned?${new URLSearchParams({ ...query, status: "PAID" })}`;
  const isLoading = result?.url !== url;

  useEffect(() => {
    let ignore = false;

    apiFetch(url)
      .then((response) => {
        if (!ignore) setResult({ url, items: response.data, meta: response.meta });
      })
      .catch((error) => {
        if (!ignore) setResult({ url, items: [], error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [url]);

  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Waste sorting and recycling</h1>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery({ ...query, page: 1, search: searchText });
        }}
      >
        <Input
          className="w-full sm:w-64"
          placeholder="Request number or customer"
          aria-label="Search by request number or customer name"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
        <select
          className="rounded-md border bg-background px-2 py-1.5 text-sm"
          aria-label="Sort by pickup date"
          value={query.sort}
          onChange={(event) => setQuery({ ...query, page: 1, sort: event.target.value })}
        >
          <option value="earliest">Earliest pickup</option>
          <option value="latest">Latest pickup</option>
        </select>
      </form>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-md bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="text-muted-foreground">No paid requests are waiting for recycling.</p>
      ) : (
        <ul className="space-y-3">
          {result.items.map((request) => {
            const done = request.items.filter((i) => i.processingStatus === "PROCESSED").length;

            return (
              <li key={request._id} className="space-y-1 rounded-md border p-4 text-sm break-words">
                <p className="font-medium break-all">{request.requestNumber}</p>
                <p>Customer: {request.customerId?.name || "Unknown"}</p>
                <p>Waste: {request.items.map((item) => item.categoryName).join(", ")}</p>
                <p>
                  Processed: {done} of {request.items.length}
                </p>
                <Link href={`/operator/recycling/${request._id}`} className="inline-block underline">
                  Record recycling
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {result?.meta && (
        <Pagination
          page={result.meta.page}
          totalPages={result.meta.totalPages}
          disabled={isLoading}
          onChange={(page) => setQuery({ ...query, page })}
        />
      )}
    </main>
  );
}