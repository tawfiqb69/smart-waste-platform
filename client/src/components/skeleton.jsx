export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-lg bg-muted ${className}`} />;
}

// Placeholder rows while a table is loading
export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="table-card space-y-3 p-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-10" />
      ))}
    </div>
  );
}