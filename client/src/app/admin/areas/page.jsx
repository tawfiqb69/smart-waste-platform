"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import AreaForm from "@/components/area-form";
import ConfirmDialog from "@/components/confirm-dialog";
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

const selectClass = "select-field";

export default function AdminAreasPage() {
  const [query, setQuery] = useState({ page: 1, search: "", status: "", sort: "newest" });
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [message, setMessage] = useState("");
  const [formFor, setFormFor] = useState(null); // "new", an area, or null
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const url = `/api/areas/admin?${new URLSearchParams(query)}`;
  const key = `${url}#${reloadCount}`;
  // Loading until we have the result for the current search.
  const isLoading = result?.key !== key;

  useEffect(() => {
    let ignore = false;

    apiFetch(url)
      .then((response) => {
        if (!ignore) setResult({ key, items: response.data, meta: response.meta });
      })
      .catch((error) => {
        if (!ignore) setResult({ key, items: [], error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [url, key]);

  function updateQuery(changes) {
    setQuery({ ...query, page: 1, ...changes });
  }

  function reload(text) {
    setMessage(text);
    setReloadCount(reloadCount + 1);
  }

  async function handleDelete() {
    setIsDeleting(true);
    try {
      const response = await apiFetch(`/api/areas/${deleting._id}`, { method: "DELETE" });
      reload(response.data.message);
    } catch (error) {
      setMessage(error.message);
    }
    setIsDeleting(false);
    setDeleting(null);
  }

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Collection areas</h1>
          <p className="text-sm text-muted-foreground">Places where customers can request pickup.</p>
        </div>
        <Button onClick={() => setFormFor("new")}>
          <Plus aria-hidden="true" /> Add area
        </Button>
      </div>

      <form
        className="flex flex-wrap gap-2 rounded-xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          updateQuery({ search: searchText });
        }}
      >
        <Input
          className="w-full sm:w-64"
          placeholder="Search by area or city"
          aria-label="Search by area or city"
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
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          className={selectClass}
          aria-label="Sort by"
          value={query.sort}
          onChange={(event) => updateQuery({ sort: event.target.value })}
        >
          <option value="newest">Newest</option>
          <option value="name">Name</option>
          <option value="city">City</option>
        </select>
      </form>

      {message && <p className="text-sm" role="status">{message}</p>}

            {isLoading ? (
        <TableSkeleton />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <EmptyState title="No areas found" text="Add an area, or change the search and filter." />
      ) : (
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Area</th>
                <th className="hidden w-28 sm:table-cell">Status</th>
                <th className="w-28 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((area) => (
                <tr key={area._id}>
                  <td className="break-words">
                    <p className="font-medium">
                      {area.name}, {area.city}
                    </p>
                    <p className="text-muted-foreground">{area.description}</p>
                    <div className="mt-1 sm:hidden">
                      <StatusBadge status={area.isActive ? "ACTIVE" : "INACTIVE"} />
                    </div>
                  </td>
                  <td className="hidden sm:table-cell">
                    <StatusBadge status={area.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="outline" aria-label={`Edit ${area.name}`} onClick={() => setFormFor(area)}>
                        <Pencil />
                      </Button>
                      <Button size="icon" variant="outline" aria-label={`Delete ${area.name}`} onClick={() => setDeleting(area)}>
                        <Trash2 />
                      </Button>
                    </div>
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

      <Dialog open={formFor !== null} onOpenChange={(open) => !open && setFormFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{formFor === "new" ? "Add area" : "Edit area"}</DialogTitle>
            <DialogDescription>Customers can only request pickup in active areas.</DialogDescription>
          </DialogHeader>
          {formFor !== null && (
            <AreaForm
              area={formFor === "new" ? null : formFor}
              onSaved={(text) => {
                setFormFor(null);
                reload(text);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name}?`}
        description="An area used in any request is deactivated instead of deleted."
        isBusy={isDeleting}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </main>
  );
}