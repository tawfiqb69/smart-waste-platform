const COLORS = {
  REQUESTED: "bg-amber-100 text-amber-800",
  APPROVED: "bg-blue-100 text-blue-800",
  SCHEDULED: "bg-indigo-100 text-indigo-800",
  COLLECTED: "bg-purple-100 text-purple-800",
  AWAITING_PAYMENT: "bg-orange-100 text-orange-800",
  PAID: "bg-teal-100 text-teal-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-200 text-gray-800",
  UNPAID: "bg-amber-100 text-amber-800",
  PENDING: "bg-blue-100 text-blue-800",
  FAILED: "bg-red-100 text-red-800",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${COLORS[status] || "bg-muted"}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}