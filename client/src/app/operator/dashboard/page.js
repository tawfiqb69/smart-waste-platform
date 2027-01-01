"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarClock, CircleCheck, ClipboardList, Inbox, PackageCheck, Scale } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ChartCard, ChartEmpty, COLORS, monthName, tooltipStyle } from "@/components/chart-card";

export default function OperatorDashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    apiFetch("/api/dashboard/operator")
      .then((response) => {
        if (!ignore) setStats(response.data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });

    return () => {
      ignore = true;
    };
  }, []);

  if (error) {
    return (
      <div className="space-y-3 rounded-xl border bg-card p-4">
        <p className="text-destructive" role="alert">{error}</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    );
  }

  // Placeholder boxes while the data loads
  if (!stats) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading dashboard">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((number) => (
            <div key={number} className="h-32 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  const cards = [
    { label: "Total assigned requests", value: stats.totalAssigned, icon: ClipboardList },
    { label: "New assigned requests", value: stats.newAssigned, icon: Inbox },
    { label: "Scheduled pickups", value: stats.scheduled, icon: CalendarClock },
    { label: "Collected requests", value: stats.collected, icon: PackageCheck },
    { label: "Completed requests", value: stats.completed, icon: CircleCheck },
    { label: "Total collected waste", value: `${stats.totalWeight} kg`, icon: Scale },
  ];

  const monthly = stats.monthly.map((item) => ({ ...item, name: monthName(item.month) }));
  const categories = stats.categories.map((item, index) => ({
    ...item,
    fill: COLORS[index % COLORS.length],
  }));

  const noCollections = monthly.every((item) => !item.count);
  const noWeight = monthly.every((item) => !item.weight);

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Your assigned pickups and collected waste.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="min-w-0 space-y-2 rounded-xl border bg-card p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
              <card.icon className="size-5" aria-hidden="true" />
            </div>
            <p className="text-2xl font-bold break-words">{card.value}</p>
            <p className="text-sm text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Collections per month">
          {noCollections ? (
            <ChartEmpty message="No collections yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} width={32} />
                <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="count" name="Collections" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Collected weight per month (kg)">
          {noWeight ? (
            <ChartEmpty message="No collected waste yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis width={40} />
                <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="weight" name="Weight (kg)" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Waste category distribution (kg)" className="lg:col-span-2">
          {categories.length === 0 ? (
            <ChartEmpty message="No collected waste yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categories} dataKey="weight" nameKey="name" outerRadius="75%" />
                <Tooltip {...tooltipStyle} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </main>
  );
}