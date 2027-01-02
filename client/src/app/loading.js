// Shown while a page is loading
export default function Loading() {
  return (
    <div role="status" className="flex flex-1 items-center justify-center py-24">
      <div className="size-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}