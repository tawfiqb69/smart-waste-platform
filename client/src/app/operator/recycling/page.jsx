"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import Pagination from "@/components/pagination";
import EmptyState from "@/components/empty-state";
import { Skeleton } from "@/components/skeleton";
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
      <div>
        <h1 className="text-2xl font-bold">Waste sorting and recycling</h1>
        <p className="text-sm text-muted-foreground">Paid requests waiting to be processed.</p>
      </div>

      <form
        className="flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery({ ...query, page: 1, search: searchText });
        }}
      >
        <div className="flex min-w-0 flex-1 gap-2">
          <Input
            className="min-w-0 flex-1"
            placeholder="Request number or customer"
            aria-label="Search by request number or customer name"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </div>
        <select
          className="select-field w-full sm:w-44"
          aria-label="Sort by pickup date"
          value={query.sort}
          onChange={(event) => setQuery({ ...query, page: 1, sort: event.target.value })}
        >
          <option value="earliest">Earliest pickup</option>
          <option value="latest">Latest pickup</option>
        </select>
      </form>

      {isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2" role="status" aria-label="Loading requests">
          {[1, 2, 3, 4].map((number) => (
            <Skeleton key={number} className="h-44" />
          ))}
        </div>
      ) : result.error ? (
        <p className="rounded-xl border bg-card p-4 text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <EmptyState title="Nothing to recycle" text="No paid requests are waiting for recycling." />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {result.items.map((request) => {
            const done = request.items.filter((i) => i.processingStatus === "PROCESSED").length;

            return (
              <li key={request._id} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-sm break-words">
                <div>
                  <p className="font-semibold break-all">{request.requestNumber}</p>
                  <p className="text-muted-foreground">{request.customerId?.name || "Unknown"}</p>
                </div>
                <p>{request.items.map((item) => item.categoryName).join(", ")}</p>

                <div className="space-y-1">
                  <p className="text-muted-foreground">
                    Processed: {done} of {request.items.length}
                  </p>
                  <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div
                      className="h-full bg-success"
                      style={{ width: `${(done / request.items.length) * 100}%` }}
                    />
                  </div>
                </div>

                <Link
                  href={`/operator/recycling/${request._id}`}
                  className="mt-auto inline-flex h-9 items-center justify-center rounded-lg border px-3 font-medium hover:bg-muted"
                >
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