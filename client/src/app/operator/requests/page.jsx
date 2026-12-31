"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const selectClass = "rounded-md border bg-background px-2 py-1.5 text-sm";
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
      <h1 className="text-2xl font-semibold">Assigned requests</h1>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          updateQuery({ search: searchText });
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
          className={selectClass}
          aria-label="Filter by status"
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
        <select
          className={selectClass}
          aria-label="Sort by pickup date"
          value={query.sort}
          onChange={(event) => updateQuery({ sort: event.target.value })}
        >
          <option value="earliest">Earliest pickup</option>
          <option value="latest">Latest pickup</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          Pickup from
          <Input
            type="date"
            className="w-40"
            value={query.from}
            onChange={(event) => updateQuery({ from: event.target.value })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          to
          <Input
            type="date"
            className="w-40"
            value={query.to}
            onChange={(event) => updateQuery({ to: event.target.value })}
          />
        </label>
      </form>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-md bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="text-muted-foreground">No requests found.</p>
      ) : (
        <ul className="space-y-3">
          {result.items.map((request) => {
            const weight = request.items.reduce((sum, item) => sum + item.estimatedWeight, 0);

            return (
              <li key={request._id} className="space-y-1 rounded-md border p-4 text-sm break-words">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium break-all">{request.requestNumber}</p>
                  <StatusBadge status={request.status} />
                </div>
                <p>Customer: {request.customerId?.name || "Unknown"}</p>
                <p>
                  Address: {request.address}
                  {request.areaId && `, ${request.areaId.name}, ${request.areaId.city}`}
                </p>
                <p>
                  Preferred: {formatDate(request.preferredDate)}, {request.preferredSlot}
                </p>
                <p>Waste: {request.items.map((item) => item.categoryName).join(", ")}</p>
                <p>Estimated weight: {Math.round(weight * 100) / 100} kg</p>
                <Link href={`/operator/requests/${request._id}`} className="inline-block underline">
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