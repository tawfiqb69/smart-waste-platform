import { Card, CardContent } from "@/components/ui/card";

// Theme colours, so charts follow light and dark mode
export const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--muted-foreground)",
];

// "2026-12" becomes "Dec".
export function monthName(month) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
}

export function ChartCard({ title, children }) {
  return (
    <Card className="min-w-0">
      <CardContent className="space-y-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="h-64 text-xs">{children}</div>
      </CardContent>
    </Card>
  );
}