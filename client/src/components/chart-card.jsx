import { Card, CardContent } from "@/components/ui/card";

export const COLORS = ["#059669", "#0284c7", "#d97706", "#7c3aed", "#dc2626", "#0d9488"];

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