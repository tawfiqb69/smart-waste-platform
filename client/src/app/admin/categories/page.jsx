"use client";

import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import CategoryForm from "@/components/category-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const selectClass = "rounded-md border bg-background px-2 py-1.5 text-sm";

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

  const meta = result?.meta;

  return (
    <main className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Waste categories</h1>
        <Button onClick={() => setFormFor("new")}>
          <Plus aria-hidden="true" /> Add category
        </Button>
      </div>

      <form
        className="flex flex-wrap gap-2"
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
          <option value="price">Price</option>
        </select>
      </form>

      {message && <p className="text-sm" role="status">{message}</p>}

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-md bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="text-muted-foreground">No categories found.</p>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b">
            <tr>
              <th className="py-2">Category</th>
              <th className="hidden w-24 py-2 sm:table-cell">Status</th>
              <th className="w-32 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((category) => (
              <tr key={category._id} className="border-b">
                <td className="py-2">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={category.image}
                      alt=""
                      className="size-12 shrink-0 rounded-md object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{category.name}</p>
                      <p className="text-muted-foreground">৳{category.pricePerKg}/kg</p>
                    </div>
                  </div>
                </td>
                <td className="hidden py-2 sm:table-cell">
                  {category.isActive ? "Active" : "Inactive"}
                </td>
                <td className="py-2">
                  <div className="flex justify-end gap-1">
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
      )}

      {meta && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button
            variant="outline"
            disabled={isLoading || meta.page <= 1}
            onClick={() => setQuery({ ...query, page: meta.page - 1 })}
          >
            Previous
          </Button>
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <Button
            variant="outline"
            disabled={isLoading || meta.page >= meta.totalPages}
            onClick={() => setQuery({ ...query, page: meta.page + 1 })}
          >
            Next
          </Button>
        </div>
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
            <div className="space-y-2 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={viewing.image} alt={viewing.name} className="h-48 w-full rounded-md object-cover" />
              <p>Price: ৳{viewing.pricePerKg} per kg</p>
              <p>Status: {viewing.isActive ? "Active" : "Inactive"}</p>
              <p>Examples: {viewing.acceptedExamples.join(", ") || "None"}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              A category used in any request is deactivated instead of deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isDeleting} onClick={handleDelete}>
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}