// Turns "YYYY-MM-DD" into a date. Returns null if it is not a real date.
function parseDay(value) {
  const day = new Date(value);
  const isReal =
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(day.getTime()) &&
    day.toISOString().startsWith(value);
  return isReal ? day : null;
}

// Builds a MongoDB date filter. Both "from" and "to" are optional.
export function dateRange(from = "", to = "") {
  const range = {};

  if (from) {
    const day = parseDay(String(from));
    if (!day) return { error: "Enter a valid start date" };
    range.$gte = day;
  }
  if (to) {
    const day = parseDay(String(to));
    if (!day) return { error: "Enter a valid end date" };
    // Less than the next day, so the whole "to" day is included.
    day.setUTCDate(day.getUTCDate() + 1);
    range.$lt = day;
  }
  if (from && to && String(from) > String(to)) {
    return { error: "Start date cannot be after end date" };
  }

  return { range: from || to ? range : null };
}