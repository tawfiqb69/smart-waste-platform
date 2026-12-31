// Totals for a completed request. Used by Customer and Admin.
export default function RecyclingSummary({ request }) {
  if (request.status !== "COMPLETED") return null;

  const total = (field) => {
    const sum = request.items.reduce((value, item) => value + (item[field] || 0), 0);
    return Math.round(sum * 100) / 100;
  };

  return (
    <p className="rounded-md border p-4 font-medium">
      Total collected: {total("actualWeight")} kg · Recyclable: {total("recyclableWeight")} kg ·
      Non-recyclable: {total("nonRecyclableWeight")} kg
    </p>
  );
}