"use client";

import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import CategoryForm from "@/components/category-form";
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

export default function AdminCategoriesPage() {
  const [query, setQuery] = useState({ page: 1, search: "", status: "", sort: "newest" });
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [message, setMessage] = useState("");

  const [formFor, setFormFor] = useState(null); // "new", a category, or null
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const url = `/api/categories/admin?${new URLSearchParams(query)}`;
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

    // Ignore an old reply if the search changes before it arrives.
    return () => {
      ignore = true;
    };
  }, [url, key]);

  // Any new search or filter starts from page 1.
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
      const response = await apiFetch(`/api/categories/${deleting._id}`, { method: "DELETE" });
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
          <h1 className="text-2xl font-bold">Waste categories</h1>
          <p className="text-sm text-muted-foreground">Manage waste types and their price per kg.</p>
        </div>
        <Button onClick={() => setFormFor("new")}>
          <Plus aria-hidden="true" /> Add category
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
          placeholder="Search by name"
          aria-label="Search by name"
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
          <option value="price">Price</option>
        </select>
      </form>

      {message && <p className="text-sm" role="status">{message}</p>}

      {isLoading ? (
        <TableSkeleton />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <EmptyState title="No categories found" text="Add a category, or change the search and filter." />
      ) : (
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th className="hidden w-28 sm:table-cell">Status</th>
                <th className="w-16 text-right sm:w-36">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((category) => (
                <tr key={category._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={category.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 break-words">
                        <p className="font-medium">{category.name}</p>
                        <p className="text-muted-foreground">৳{category.pricePerKg}/kg</p>
                        <div className="mt-1 sm:hidden">
                          <StatusBadge status={category.isActive ? "ACTIVE" : "INACTIVE"} />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell">
                    <StatusBadge status={category.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td>
                    {/* Buttons are stacked on phones to save width */}
                    <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
                      <Button size="icon" variant="outline" aria-label={`View ${category.name}`} onClick={() => setViewing(category)}>
                        <Eye />
                      </Button>
                      <Button size="icon" variant="outline" aria-label={`Edit ${category.name}`} onClick={() => setFormFor(category)}>
                        <Pencil />
                      </Button>
                      <Button size="icon" variant="outline" aria-label={`Delete ${category.name}`} onClick={() => setDeleting(category)}>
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
            <DialogTitle>{formFor === "new" ? "Add category" : "Edit category"}</DialogTitle>
            <DialogDescription>Customers see active categories only.</DialogDescription>
          </DialogHeader>
          {formFor !== null && (
            <CategoryForm
              category={formFor === "new" ? null : formFor}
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
            <DialogTitle>{viewing?.name}</DialogTitle>
            <DialogDescription>{viewing?.description}</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-3 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={viewing.image} alt={viewing.name} className="h-48 w-full rounded-xl object-cover" />
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-bold">৳{viewing.pricePerKg} per kg</p>
                <StatusBadge status={viewing.isActive ? "ACTIVE" : "INACTIVE"} />
              </div>
              <p className="break-words">
                <span className="text-muted-foreground">Accepted examples: </span>
                {viewing.acceptedExamples.join(", ") || "None"}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name}?`}
        description="A category used in any request is deactivated instead of deleted."
        isBusy={isDeleting}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </main>
  );
}