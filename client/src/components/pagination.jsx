import { Button } from "@/components/ui/button";

export default function Pagination({ page, totalPages, disabled, onChange }) {
  return (
    <div className="flex items-center justify-end gap-2 text-sm">
      <Button variant="outline" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span>
        Page {page} of {totalPages}
      </span>
      <Button
        variant="outline"
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </Button>
    </div>
  );
}