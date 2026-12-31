"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const SELECT_CLASS = "h-9 rounded-md border bg-background px-2 text-sm";

function Details({ payment }) {
  const rows = [
    ["Request number", payment.requestId?.requestNumber || "—"],
    ["Transaction ID", payment.transactionId || "—"],
    ["Amount", formatMoney(payment.amount)],
    ["Method", payment.method],
    ["Date", formatDate(payment.paidAt || payment.createdAt)],
    ["Status", <StatusBadge key="status" status={payment.status} />],
  ];

  return (
    <div className="space-y-3 text-sm">
      <dl className="space-y-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
      </dl>
      {payment.requestId && (
        <Link href={`/dashboard/requests/${payment.requestId._id}`} className="underline">
          View request
        </Link>
      )}
    </div>
  );
}

export default function PaymentsPage() {
  const [term, setTerm] = useState("");
  const [filters, setFilters] = useState({ page: 1, search: "", status: "", sort: "latest" });
  const [result, setResult] = useState(null);
  const [detail, setDetail] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  const query = new URLSearchParams(filters).toString();
  const isLoading = result?.query !== query;

  useEffect(() => {
    let ignore = false;

    apiFetch(`/api/payments?${query}`)
      .then((response) => {
        if (!ignore) setResult({ query, data: response.data, meta: response.meta });
      })
      .catch((error) => {
        if (!ignore) setResult({ query, error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [query, reloadCount]);

  // Any new search or filter starts again from page 1.
  function change(values) {
    setFilters({ ...filters, page: 1, ...values });
  }

  function handleSearch(event) {
    event.preventDefault();
    change({ search: term.trim() });
  }

  async function openDetails(id) {
    setDetail({ id });
    let next;
    try {
      const response = await apiFetch(`/api/payments/${id}`);
      next = { id, payment: response.data };
    } catch (error) {
      next = { id, error: error.message };
    }
    // Ignore the reply if the dialog was closed in the meantime.
    setDetail((current) => (current?.id === id ? next : current));
  }

  function closeDetails() {
    setDetail(null);
    setReloadCount(reloadCount + 1); // a pending payment may have changed
  }

  return (
    <main className="space-y-4 text-sm">
      <h1 className="text-2xl font-semibold">Payment history</h1>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
        <Input
          className="w-full sm:w-64"
          placeholder="Request no. or transaction ID"
          aria-label="Search payments"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        <Button type="submit">Search</Button>
        <select
          className={SELECT_CLASS}
          aria-label="Filter by status"
          value={filters.status}
          onChange={(event) => change({ status: event.target.value })}
        >
          <option value="">All statuses</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
        </select>
        <select
          className={SELECT_CLASS}
          aria-label="Sort by date"
          value={filters.sort}
          onChange={(event) => change({ sort: event.target.value })}
        >
          <option value="latest">Latest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </form>

      {!result || (isLoading && result.error) ? (
        <div className="h-64 animate-pulse rounded-md bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.data.length === 0 ? (
        <p className="text-muted-foreground">No payments found.</p>
      ) : (
        <>
          <div className={`overflow-x-auto rounded-md border ${isLoading ? "opacity-50" : ""}`}>
            <table className="w-full whitespace-nowrap text-left">
              <thead className="border-b">
                <tr>
                  {["Request", "Transaction ID", "Amount", "Method", "Date", "Status", ""].map(
                    (heading) => (
                      <th key={heading} className="p-3 font-medium">{heading}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {result.data.map((payment) => (
                  <tr key={payment._id} className="border-b last:border-0">
                    <td className="p-3">{payment.requestId?.requestNumber || "—"}</td>
                    <td className="p-3">{payment.transactionId || "—"}</td>
                    <td className="p-3">{formatMoney(payment.amount)}</td>
                    <td className="p-3 capitalize">{payment.method}</td>
                    <td className="p-3">{formatDate(payment.paidAt || payment.createdAt)}</td>
                    <td className="p-3"><StatusBadge status={payment.status} /></td>
                    <td className="p-3">
                      <Button variant="outline" onClick={() => openDetails(payment._id)}>
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            disabled={isLoading}
            onChange={(page) => setFilters({ ...filters, page })}
          />
        </>
      )}

      <Dialog open={Boolean(detail)} onOpenChange={(open) => !open && closeDetails()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment details</DialogTitle>
          </DialogHeader>
          {detail?.error ? (
            <p className="text-destructive" role="alert">{detail.error}</p>
          ) : detail?.payment ? (
            <Details payment={detail.payment} />
          ) : (
            <div className="h-40 animate-pulse rounded-md bg-muted" />
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}