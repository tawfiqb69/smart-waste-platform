"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import AdminRequestDetails from "@/components/admin-request-details";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const selectClass = "rounded-md border bg-background px-2 py-1.5 text-sm";
const STATUSES = ["REQUESTED", "APPROVED", "REJECTED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED", "CANCELLED"];
const PAYMENT_STATUSES = ["UNPAID", "PENDING", "PAID", "FAILED"];

function RequestList() {
  const router = useRouter();
  // The open request comes from the URL, so notification links work.
  const openId = useSearchParams().get("request");

impo  const [query, setQuery] = useState({ page: 1, search: "", status: "", paymentStatus: "", areaId: "", from: "", to: "", sort: "newest" });
  const [areas, setAreas] = useState([]);
  const [areaError, setAreaError] = useState("");rt { ChartCard, COLORS, monthName } from "@/components/chart-card";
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
      <h1 className="text-2xl font-semibold">Collection requests</h1>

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
          className={selectClass}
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
          className={selectClass}
          aria-label="Sort by date"
          value={query.sort}
          onChange={(event) => updateQuery({ sort: event.target.value })}
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>
        <select
          className={selectClass}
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
        {areaError && <p className="w-full text-sm text-destructive" role="alert">{areaError}</p>}
      </form>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-md bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="text-muted-foreground">No requests found.</p>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b">
            <tr>
              <th className="py-2">Request</th>
              <th className="hidden w-44 py-2 md:table-cell">Status</th>
              <th className="hidden w-24 py-2 md:table-cell">Payment</th>
              <th className="w-20 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((request) => (
              <tr key={request._id} className="border-b">
                <td className="py-2 pr-2 break-words">
                  <p className="font-medium break-all">{request.requestNumber}</p>
                  <p>{request.customerId?.name || "Unknown customer"}</p>
                  <p className="text-muted-foreground">{formatDate(request.createdAt)}</p>
                  <div className="flex flex-wrap gap-1 md:hidden">
                    <StatusBadge status={request.status} />
                    <StatusBadge status={request.paymentStatus} />
                  </div>
                </td>
                <td className="hidden py-2 md:table-cell">
                  <StatusBadge status={request.status} />
                </td>
                <td className="hidden py-2 md:table-cell">
                  <StatusBadge status={request.paymentStatus} />
                </td>
                <td className="py-2 text-right">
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
    <Suspense fallback={<div className="h-48 animate-pulse rounded-md bg-muted" />}>
      <RequestList />
    </Suspense>
  );
}