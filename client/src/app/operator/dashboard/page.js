"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiFetch } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";

import { ChartCard, COLORS, monthName } from "@/components/chart-card";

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

  if (error) return <p className="text-destructive" role="alert">{error}</p>;
  if (!stats) return <div className="h-64 animate-pulse rounded-md bg-muted" />;

  const cards = [
    { label: "Total assigned requests", value: stats.totalAssigned },
    { label: "New assigned requests", value: stats.newAssigned },
    { label: "Scheduled pickups", value: stats.scheduled },
    { label: "Collected requests", value: stats.collected },
    { label: "Completed requests", value: stats.completed },
    { label: "Total collected waste", value: `${stats.totalWeight} kg` },
  ];

  const monthly = stats.monthly.map((item) => ({ ...item, name: monthName(item.month) }));
  const categories = stats.categories.map((item, index) => ({
    ...item,
    fill: COLORS[index % COLORS.length],
  }));

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent>
              <p className="text-sm text-muted-foreground">{card.label}</p>
              <p className="text-2xl font-semibold break-words">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Collections per month">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} width={32} />
              <Tooltip />
              <Bar dataKey="count" name="Collections" fill={COLORS[0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Collected weight per month (kg)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis width={40} />
              <Tooltip />
              <Bar dataKey="weight" name="Weight (kg)" fill={COLORS[1]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Waste category distribution (kg)">
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No collected waste yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categories} dataKey="weight" nameKey="name" outerRadius="75%" />
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </main>
  );
}