export function formatDate(value) {
  if (!value) return "Not set";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

export function formatMoney(value) {
  return value == null ? "Not calculated yet" : `৳${value.toFixed(2)}`;
}