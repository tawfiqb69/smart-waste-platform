"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My requests</h1>
          <p className="text-sm text-muted-foreground">Track every pickup you have booked.</p>
        </div>
        <Link href="/dashboard/request-pickup" className={buttonVariants({ size: "lg" })}>
          <Plus className="size-4" />
          Request a pickup
        </Link>
      </div>

      <form
        className="flex flex-wrap gap-2 rounded-xl border bg-card p-3"
        onSubmit={(event) => {
          event.preventDefault();
          updateQuery({ search: searchText });
        }}
      >
        <div className="flex w-full gap-2 sm:w-auto">
          <Input
            className="min-w-0 sm:w-64"
            placeholder="Search by request number"
            aria-label="Search by request number"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          <Button type="submit" variant="outline">
            <Search className="size-4" />
            Search
          </Button>
        </div>
        <select
          className="select-field sm:ml-auto"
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
          className="select-field"
          aria-label="Sort by request date"
          value={query.sort}
          onChange={(event) => updateQuery({ sort: event.target.value })}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </form>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
          No requests found.
        </p>
      ) : (
        <ul className="space-y-3">
          {result.items.map((request) => (
            <li
              key={request._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold break-all">{request.requestNumber}</p>
                  <StatusBadge status={request.status} />
                </div>
                <p className="mt-1 break-words">
                  {request.items.map((item) => item.categoryName).join(", ")}
                </p>
                <p className="text-muted-foreground">{formatDate(request.createdAt)}</p>
              </div>
              <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
                <p className="font-semibold">
                  {formatMoney(request.finalFee ?? request.estimatedFee)}
                  {request.finalFee == null && (
                    <span className="font-normal text-muted-foreground"> (estimate)</span>
                  )}
                </p>
                <Link
                  href={`/dashboard/requests/${request._id}`}
                  className={buttonVariants({ variant: "outline" })}
                >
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