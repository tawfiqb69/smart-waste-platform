// Totals for a completed request. Used by Customer and Admin.
export default function RecyclingSummary({ request }) {
  if (request.status !== "COMPLETED") return null;

  const total = (field) => {
    const sum = request.items.reduce((value, item) => value + (item[field] || 0), 0);
    return Math.round(sum * 100) / 100;
  };

  const totals = [
    { label: "Total collected", value: total("actualWeight") },
    { label: "Recyclable", value: total("recyclableWeight") },
    { label: "Non-recyclable", value: total("nonRecyclableWeight") },
  ];

  return (
    <dl className="grid grid-cols-3 gap-2 rounded-xl border border-success/30 bg-success/10 p-4 text-center">
      {totals.map((item) => (
        <div key={item.label} className="min-w-0">
          <dd className="text-lg font-bold break-words text-success">{item.value} kg</dd>
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}