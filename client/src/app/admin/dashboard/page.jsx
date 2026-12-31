"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { ChartCard, COLORS, monthName } from "@/components/chart-card";
import { Card, CardContent } from "@/components/ui/card";

function MonthlyChart({ data, dataKey, name, color }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" />
        <YAxis allowDecimals={false} width={48} />
        <Tooltip />
        <Bar dataKey={dataKey} name={name} fill={color} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function DonutChart({ data, dataKey }) {
  if (!data.some((item) => item[dataKey] > 0)) {
    return <p className="text-sm text-muted-foreground">No data yet.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey={dataKey} nameKey="name" innerRadius="45%" outerRadius="75%" />
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

// columns: [{ key, label }]. The table scrolls sideways on small screens.
function StatsTable({ title, columns, rows }) {
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No data yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-muted">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="p-3 font-medium">{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td key={column.key} className="p-3">{row[column.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    apiFetch("/api/dashboard/admin")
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

  const { totals } = stats;
  const cards = [
    { label: "Total customers", value: totals.customers },
    { label: "Total operators", value: totals.operators },
    { label: "Total collection requests", value: totals.requests },
    { label: "Pending requests", value: totals.pending },
    { label: "Scheduled pickups", value: totals.scheduled },
    { label: "Completed requests", value: totals.completed },
    { label: "Total waste collected", value: `${totals.collectedWeight} kg` },
    { label: "Total recycled waste", value: `${totals.recycledWeight} kg` },
    { label: "Total revenue", value: formatMoney(totals.revenue) },
  ];

  const monthly = stats.monthly.map((item) => ({ ...item, name: monthName(item.month) }));
  const categories = stats.categories.map((item, index) => ({
    ...item,
    fill: COLORS[index % COLORS.length],
  }));
  const recycling = [
    { name: "Recycled", weight: stats.recycling.recyclable, fill: COLORS[0] },
    { name: "Non-recycled", weight: stats.recycling.nonRecyclable, fill: COLORS[4] },
  ];
  const statuses = stats.statuses.map((item) => ({
    name: item.status.replaceAll("_", " "),
    count: item.count,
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
        <ChartCard title="Monthly collection requests">
          <MonthlyChart data={monthly} dataKey="requests" name="Requests" color={COLORS[0]} />
        </ChartCard>
        <ChartCard title="Monthly revenue (BDT)">
          <MonthlyChart data={monthly} dataKey="revenue" name="Revenue (BDT)" color={COLORS[3]} />
        </ChartCard>
        <ChartCard title="Monthly collected waste (kg)">
          <MonthlyChart data={monthly} dataKey="weight" name="Weight (kg)" color={COLORS[1]} />
        </ChartCard>
        <ChartCard title="Request status distribution">
          {statuses.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statuses} layout="vertical">
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={130} interval={0} />
                <Tooltip />
                <Bar dataKey="count" name="Requests" fill={COLORS[5]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
        <ChartCard title="Waste category distribution (kg)">
          <DonutChart data={categories} dataKey="weight" />
        </ChartCard>
        <ChartCard title="Recycled vs non-recycled (kg)">
          <DonutChart data={recycling} dataKey="weight" />
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <StatsTable
          title="Area-wise collections"
          columns={[
            { key: "name", label: "Area" },
            { key: "city", label: "City" },
            { key: "collections", label: "Collections" },
            { key: "weight", label: "Weight (kg)" },
          ]}
          rows={stats.areas}
        />
        <StatsTable
          title="Recycling centre performance"
          columns={[
            { key: "name", label: "Centre" },
            { key: "processedItems", label: "Items" },
            { key: "weight", label: "Weight (kg)" },
            { key: "recyclable", label: "Recycled (kg)" },
            { key: "nonRecyclable", label: "Non-recycled (kg)" },
          ]}
          rows={stats.centers}
        />
      </div>
    </main>
  );
}