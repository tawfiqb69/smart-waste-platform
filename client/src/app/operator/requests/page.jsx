"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Scale } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import EmptyState from "@/components/empty-state";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUSES = ["APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED", "REJECTED", "CANCELLED"];

export default function OperatorRequestsPage() {
  const [query, setQuery] = useState({ page: 1, search: "", status: "", from: "", to: "", sort: "earliest" });
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);

  const url = `/api/requests/assigned?${new URLSearchParams(query)}`;
  // Loading until we have the result for the current search.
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

  function updateQuery(changes) {
    setQuery({ ...query, page: 1, ...changes });
  }

  return (
    <main className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Assigned requests</h1>
        <p className="text-sm text-muted-foreground">Pickups assigned to you.</p>
      </div>

      <form
        className="space-y-3 rounded-xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          updateQuery({ search: searchText });
        }}
      >
        <div className="flex gap-2">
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-sm">
            <span className="block text-muted-foreground">Status</span>
            <select
              className="select-field w-full"
              value={query.status}
              onChange={(event) => updateQuery({ status: event.target.value })}
            >
              <option value="">All statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="block text-muted-foreground">Sort by</span>
            <select
              className="select-field w-full"
              value={query.sort}
              onChange={(event) => updateQuery({ sort: event.target.value })}
            >
              <option value="earliest">Earliest pickup</option>
              <option value="latest">Latest pickup</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="block text-muted-foreground">Pickup from</span>
            <Input type="date" value={query.from} onChange={(event) => updateQuery({ from: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block text-muted-foreground">Pickup to</span>
            <Input type="date" value={query.to} onChange={(event) => updateQuery({ to: event.target.value })} />
          </label>
        </div>
      </form>

      {isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2" role="status" aria-label="Loading requests">
          {[1, 2, 3, 4].map((number) => (
            <Skeleton key={number} className="h-48" />
          ))}
        </div>
      ) : result.error ? (
        <p className="rounded-xl border bg-card p-4 text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <EmptyState title="No requests found" text="Try a different search or filter." />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {result.items.map((request) => {
            const weight = request.items.reduce((sum, item) => sum + item.estimatedWeight, 0);

            return (
              <li key={request._id} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-sm break-words">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold break-all">{request.requestNumber}</p>
                    <p className="text-muted-foreground">{request.customerId?.name || "Unknown"}</p>
                  </div>
                  <StatusBadge status={request.status} />
                </div>

                <div className="space-y-1">
                  <p className="flex gap-2">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0">
                      {request.address}
                      {request.areaId && `, ${request.areaId.name}, ${request.areaId.city}`}
                    </span>
                  </p>
                  <p className="flex gap-2">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      {formatDate(request.preferredDate)}, {request.preferredSlot}
                    </span>
                  </p>
                  <p className="flex gap-2">
                    <Scale className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0">
                      {Math.round(weight * 100) / 100} kg estimated: {request.items.map((item) => item.categoryName).join(", ")}
                    </span>
                  </p>
                </div>

                <Link
                  href={`/operator/requests/${request._id}`}
                  className="mt-auto inline-flex h-9 items-center justify-center rounded-lg border px-3 font-medium hover:bg-muted"
                >
                  View details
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