// [badge background, dot colour] for each tone
const TONES = {
  waiting: ["bg-chart-3/15", "bg-chart-3"],
  progress: ["bg-chart-4/15", "bg-chart-4"],
  collected: ["bg-chart-5/20", "bg-chart-5"],
  good: ["bg-success/15", "bg-success"],
  bad: ["bg-destructive/10", "bg-destructive"],
  off: ["bg-muted", "bg-muted-foreground"],
};

const STATUS_TONES = {
  REQUESTED: "waiting",
  APPROVED: "progress",
  SCHEDULED: "progress",
  COLLECTED: "collected",
  AWAITING_PAYMENT: "waiting",
  PAID: "good",
  COMPLETED: "good",
  REJECTED: "bad",
  CANCELLED: "off",
  UNPAID: "waiting",
  PENDING: "progress",
  FAILED: "bad",
  PROCESSED: "good",
  ACTIVE: "good",
  INACTIVE: "off",
};

export default function StatusBadge({ status }) {
  const [background, dot] = TONES[STATUS_TONES[status] || "off"];
  // "AWAITING_PAYMENT" becomes "Awaiting payment"
  const text = status.charAt(0) + status.slice(1).toLowerCase().replaceAll("_", " ");

  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${background}`}>
      <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {text}
    </span>
  );
}