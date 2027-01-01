"use client";

import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import OperatorForm from "@/components/operator-form";
import OperatorDetails from "@/components/operator-details";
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

export default function AdminOperatorsPage() {
  const [query, setQuery] = useState({ page: 1, search: "", status: "", sort: "newest" });
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [message, setMessage] = useState("");
  const [formFor, setFormFor] = useState(null); // "new", an operator, or null
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const url = `/api/operators?${new URLSearchParams(query)}`;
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
      const response = await apiFetch(`/api/operators/${deleting._id}`, { method: "DELETE" });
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
          <h1 className="text-2xl font-bold">Operators</h1>
          <p className="text-sm text-muted-foreground">Create and manage pickup staff accounts.</p>
        </div>
        <Button onClick={() => setFormFor("new")}>
          <Plus aria-hidden="true" /> Add operator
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
          placeholder="Search by name, email or phone"
          aria-label="Search by name, email or phone"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
        <select
          className="select-field"
          aria-label="Filter by status"
          value={query.status}
          onChange={(event) => updateQuery({ status: event.target.value })}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          className="select-field"
          aria-label="Sort by"
          value={query.sort}
          onChange={(event) => updateQuery({ sort: event.target.value })}
        >
          <option value="newest">Newest</option>
          <option value="name">Name</option>
        </select>
      </form>

      {message && <p className="text-sm" role="status">{message}</p>}

      {isLoading ? (
        <TableSkeleton />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <EmptyState title="No operators found" text="Add an operator, or change the search and filter." />
      ) : (
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Operator</th>
                <th className="hidden w-28 sm:table-cell">Status</th>
                <th className="w-16 text-right sm:w-36">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((operator) => (
                <tr key={operator._id}>
                  <td className="break-words">
                    <p className="font-medium">{operator.name}</p>
                    <p className="break-all text-muted-foreground">{operator.email}</p>
                    <div className="mt-1 sm:hidden">
                      <StatusBadge status={operator.isActive ? "ACTIVE" : "INACTIVE"} />
                    </div>
                  </td>
                  <td className="hidden sm:table-cell">
                    <StatusBadge status={operator.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td>
                    {/* Buttons are stacked on phones to save width */}
                    <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
                      <Button size="icon" variant="outline" aria-label={`View ${operator.name}`} onClick={() => setViewing(operator)}>
                        <Eye />
                      </Button>
                      <Button size="icon" variant="outline" aria-label={`Edit ${operator.name}`} onClick={() => setFormFor(operator)}>
                        <Pencil />
                      </Button>
                      <Button size="icon" variant="outline" aria-label={`Delete ${operator.name}`} onClick={() => setDeleting(operator)}>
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
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{formFor === "new" ? "Add operator" : "Edit operator"}</DialogTitle>
            <DialogDescription>Inactive operators cannot use their dashboard.</DialogDescription>
          </DialogHeader>
          {formFor !== null && (
            <OperatorForm
              operator={formFor === "new" ? null : formFor}
              onSaved={(text) => {
                setFormFor(null);
                reload(text);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Operator details</DialogTitle>
            <DialogDescription>Account and collection statistics.</DialogDescription>
          </DialogHeader>
          {viewing && <OperatorDetails key={viewing._id} id={viewing._id} />}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name}?`}
        description="An operator with collection records is deactivated instead of deleted."
        isBusy={isDeleting}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </main>
  );
}