// Theme colours, so charts follow light and dark mode
export const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--muted-foreground)",
];

// Makes the chart popup readable in both themes
export const tooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    borderColor: "var(--border)",
    borderRadius: 8,
  },
  labelStyle: { color: "var(--popover-foreground)" },
  itemStyle: { color: "var(--popover-foreground)" },
};

// "2026-12" becomes "Dec".
export function monthName(month) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
}

export function ChartCard({ title, children, className = "" }) {
  return (
    <section className={`min-w-0 space-y-3 rounded-xl border bg-card p-4 ${className}`}>
      <h2 className="text-base font-semibold">{title}</h2>
      {/* The extra classes colour the axis text and grid lines */}
      <div className="h-64 text-xs [&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border">
        {children}
      </div>
    </section>
  );
}

// Shown inside a chart card when there is no data
export function ChartEmpty({ message }) {
  return (
    <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}