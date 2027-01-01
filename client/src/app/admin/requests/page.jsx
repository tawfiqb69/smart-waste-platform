"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import AdminRequestDetails from "@/components/admin-request-details";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import EmptyState from "@/components/empty-state";
import { TableSkeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STATUSES = ["REQUESTED", "APPROVED", "REJECTED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED", "CANCELLED"];
const PAYMENT_STATUSES = ["UNPAID", "PENDING", "PAID", "FAILED"];

function RequestList() {
  const router = useRouter();
  // The open request comes from the URL, so notification links work.
  const openId = useSearchParams().get("request");

  const [query, setQuery] = useState({ page: 1, search: "", status: "", paymentStatus: "", areaId: "", from: "", to: "", sort: "newest" });
  const [areas, setAreas] = useState([]);
  const [areaError, setAreaError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);

  const url = `/api/requests?${new URLSearchParams(query)}`;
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
  }, [url, openId]);

  // Load the areas once for the dropdown.
  useEffect(() => {
    apiFetch("/api/requests/areas")
      .then((response) => setAreas(response.data))
      .catch((error) => setAreaError(error.message));
  }, []);

  function updateQuery(changes) {
    setQuery({ ...query, page: 1, ...changes });
  }

  return (
    <main className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Collection requests</h1>
        <p className="text-sm text-muted-foreground">Review, assign and track every pickup.</p>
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

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <select
            className="select-field"
            aria-label="Filter by request status"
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
            aria-label="Filter by payment status"
            value={query.paymentStatus}
            onChange={(event) => updateQuery({ paymentStatus: event.target.value })}
          >
            <option value="">All payments</option>
            {PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <select
            className="select-field"
            aria-label="Filter by area"
            value={query.areaId}
            onChange={(event) => updateQuery({ areaId: event.target.value })}
          >
            <option value="">All areas</option>
            {areas.map((area) => (
              <option key={area._id} value={area._id}>
                {area.name}, {area.city}
              </option>
            ))}
          </select>
          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">Pickup from</span>
            <Input type="date" value={query.from} onChange={(event) => updateQuery({ from: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">Pickup to</span>
            <Input type="date" value={query.to} onChange={(event) => updateQuery({ to: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block text-muted-foreground">Sort by date</span>
            <select
              className="select-field w-full"
              value={query.sort}
              onChange={(event) => updateQuery({ sort: event.target.value })}
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </label>
        </div>

        {areaError && <p className="text-sm text-destructive" role="alert">{areaError}</p>}
      </form>

      {isLoading ? (
        <TableSkeleton />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <EmptyState title="No requests found" text="Change the search or filters." />
      ) : (
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request</th>
                <th className="hidden w-48 lg:table-cell">Status</th>
                <th className="hidden w-28 lg:table-cell">Payment</th>
                <th className="w-24 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((request) => (
                <tr key={request._id}>
                  <td className="break-words">
                    <p className="font-medium break-all">{request.requestNumber}</p>
                    <p>{request.customerId?.name || "Unknown customer"}</p>
                    <p className="text-muted-foreground">{formatDate(request.createdAt)}</p>
                    <div className="mt-1 flex flex-wrap gap-1 lg:hidden">
                      <StatusBadge status={request.status} />
                      <StatusBadge status={request.paymentStatus} />
                    </div>
                  </td>
                  <td className="hidden lg:table-cell">
                    <StatusBadge status={request.status} />
                  </td>
                  <td className="hidden lg:table-cell">
                    <StatusBadge status={request.paymentStatus} />
                  </td>
                  <td className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`View ${request.requestNumber}`}
                      onClick={() => router.push(`/admin/requests?request=${request._id}`, { scroll: false })}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result?.meta && (
        <Pagination
          page={result.meta.page}
          totalPages={result.meta.totalPages}
          disabled={isLoading}
          onChange={(page) => setQuery({ ...query, page })}
        />
      )}

      <Dialog
        open={openId !== null}
        onOpenChange={(open) => !open && router.replace("/admin/requests", { scroll: false })}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Request details</DialogTitle>
            <DialogDescription>Customer, pickup and waste information.</DialogDescription>
          </DialogHeader>
          {openId && <AdminRequestDetails key={openId} requestId={openId} />}
        </DialogContent>
      </Dialog>
    </main>
  );
}

// useSearchParams needs a Suspense boundary in Next.js.
export default function AdminRequestsPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <RequestList />
    </Suspense>
  );
}