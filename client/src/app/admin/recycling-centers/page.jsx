"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import CenterForm from "@/components/center-form";
import ConfirmDialog from "@/components/confirm-dialog";
import Pagination from "@/components/pagination";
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

export default function AdminCentersPage() {
  const [query, setQuery] = useState({ page: 1, search: "", status: "", sort: "newest" });
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [message, setMessage] = useState("");
  const [formFor, setFormFor] = useState(null); // "new", a centre, or null
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const url = `/api/recycling-centers/admin?${new URLSearchParams(query)}`;
  const key = `${url}#${reloadCount}`;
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
      const response = await apiFetch(`/api/recycling-centers/${deleting._id}`, {
        method: "DELETE",
      });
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
        <h1 className="text-2xl font-semibold">Recycling centres</h1>
        <Button onClick={() => setFormFor("new")}>
          <Plus aria-hidden="true" /> Add centre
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
          placeholder="Search by name or address"
          aria-label="Search by name or address"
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
        </select>
      </form>

      {message && <p className="text-sm" role="status">{message}</p>}

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-md bg-muted" />
      ) : result.error ? (
        <p className="text-destructive" role="alert">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="text-muted-foreground">No centres found.</p>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b">
            <tr>
              <th className="py-2">Centre</th>
              <th className="hidden w-24 py-2 sm:table-cell">Status</th>
              <th className="w-24 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((center) => (
              <tr key={center._id} className="border-b">
                <td className="py-2 pr-2 break-words">
                  <p className="font-medium">{center.name}</p>
                  <p className="text-muted-foreground">{center.address}</p>
                  <p className="sm:hidden">{center.isActive ? "Active" : "Inactive"}</p>
                </td>
                <td className="hidden py-2 sm:table-cell">
                  {center.isActive ? "Active" : "Inactive"}
                </td>
                <td className="py-2">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="outline" aria-label={`Edit ${center.name}`} onClick={() => setFormFor(center)}>
                      <Pencil />
                    </Button>
                    <Button size="icon" variant="outline" aria-label={`Delete ${center.name}`} onClick={() => setDeleting(center)}>
                      <Trash2 />
                    </Button>
                  </div>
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

      <Dialog open={formFor !== null} onOpenChange={(open) => !open && setFormFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{formFor === "new" ? "Add centre" : "Edit centre"}</DialogTitle>
            <DialogDescription>Operators can only select active centres.</DialogDescription>
          </DialogHeader>
          {formFor !== null && (
            <CenterForm
              center={formFor === "new" ? null : formFor}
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
        description="A centre used in any record is deactivated instead of deleted."
        isBusy={isDeleting}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </main>
  );
}