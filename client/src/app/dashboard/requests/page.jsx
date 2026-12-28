"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const selectClass = "rounded-md border bg-background px-2 py-1.5 text-sm";
const STATUSES = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

export default function MyRequestsPage() {
  const [query, setQuery] = useState({ page: 1, search: "", status: "", sort: "newest" });
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);

  const url = `/api/requests?${new URLSearchParams(query)}`;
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
      <h1 className="text-2xl font-semibold">My requests</h1>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          updateQuery({ search: searchText });
        }}
      >
        <Input
          className="w-full sm:w-64"
          placeholder="Search by request number"
          aria-label="Search by request number"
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
          aria-label="Sort by request date"
          value={query.sort}
          onChange={(event) => updateQuery({ sort: event.target.value })}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </form>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-md bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="text-muted-foreground">No requests found.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {result.items.map((request) => (
            <li key={request._id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium break-all">{request.requestNumber}</p>
                <p className="text-muted-foreground break-words">
                  {request.items.map((item) => item.categoryName).join(", ")}
                </p>
                <p className="text-muted-foreground">
                  {formatDate(request.createdAt)} · {formatMoney(request.finalFee ?? request.estimatedFee)}
                  {request.finalFee == null && " (estimate)"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={request.status} />
                <Link href={`/dashboard/requests/${request._id}`} className="underline">
                  View
                </Link>
              </div>
            </li>
          ))}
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