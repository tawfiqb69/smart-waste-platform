"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import Pagination from "@/components/pagination";
import StatusBadge from "@/components/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

function Details({ payment }) {
  const rows = [
    ["Request number", payment.requestId?.requestNumber || "—"],
    ["Transaction ID", payment.transactionId || "—"],
    ["Method", <span key="method" className="capitalize">{payment.method}</span>],
    ["Date", formatDate(payment.paidAt || payment.createdAt)],
  ];

  return (
    <div className="space-y-4 text-sm">
      <div className="rounded-xl bg-muted/60 p-4 text-center">
        <p className="mb-2 text-2xl font-bold">{formatMoney(payment.amount)}</p>
        <StatusBadge status={payment.status} />
      </div>
      <dl className="divide-y">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-2 py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 font-medium break-all">{value}</dd>
          </div>
        ))}
      </dl>
      {payment.requestId && (
        <Link
          href={`/dashboard/requests/${payment.requestId._id}`}
          className={buttonVariants({ className: "w-full" })}
        >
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
      <div>
        <h1 className="text-2xl font-bold">Payment history</h1>
        <p className="text-muted-foreground">Your collection fee payments.</p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2 rounded-xl border bg-card p-3">
        <div className="flex w-full gap-2 sm:w-auto">
          <Input
            className="min-w-0 sm:w-64"
            placeholder="Request no. or transaction ID"
            aria-label="Search payments"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <Button type="submit" variant="outline">
            <Search className="size-4" />
            Search
          </Button>
        </div>
        <select
          className="select-field sm:ml-auto"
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
          className="select-field"
          aria-label="Sort by date"
          value={filters.sort}
          onChange={(event) => change({ sort: event.target.value })}
        >
          <option value="latest">Latest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </form>

      {!result || (isLoading && result.error) ? (
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.data.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
          No payments found.
        </p>
      ) : (
        <>
          <div className={isLoading ? "opacity-50" : ""}>
            {/* Cards for phones, tablets and narrow desktops */}
            <ul className="grid gap-3 md:grid-cols-2 xl:hidden">
              {result.data.map((payment) => (
                <li key={payment._id} className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-lg font-bold">{formatMoney(payment.amount)}</p>
                    <StatusBadge status={payment.status} />
                  </div>
                  <p className="font-medium break-all">{payment.requestId?.requestNumber || "—"}</p>
                  <p className="break-all text-muted-foreground">
                    Transaction: {payment.transactionId || "—"}
                  </p>
                  <p className="text-muted-foreground">
                    <span className="capitalize">{payment.method}</span> ·{" "}
                    {formatDate(payment.paidAt || payment.createdAt)}
                  </p>
                  <Button variant="outline" className="mt-auto" onClick={() => openDetails(payment._id)}>
                    View Details
                  </Button>
                </li>
              ))}
            </ul>

            {/* Table for wide screens */}
            <div className="table-card hidden xl:block">
              <table className="data-table">
                <thead>
                  <tr>
                    {["Request", "Transaction ID", "Amount", "Method", "Date", "Status", "Action"].map(
                      (heading) => (
                        <th key={heading}>{heading}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((payment) => (
                    <tr key={payment._id}>
                      <td className="break-all">{payment.requestId?.requestNumber || "—"}</td>
                      <td className="break-all">{payment.transactionId || "—"}</td>
                      <td className="font-medium">{formatMoney(payment.amount)}</td>
                      <td className="capitalize">{payment.method}</td>
                      <td>{formatDate(payment.paidAt || payment.createdAt)}</td>
                      <td><StatusBadge status={payment.status} /></td>
                      <td>
                        <Button variant="outline" onClick={() => openDetails(payment._id)}>
                          Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
            <div className="h-40 animate-pulse rounded-xl bg-muted" />
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}