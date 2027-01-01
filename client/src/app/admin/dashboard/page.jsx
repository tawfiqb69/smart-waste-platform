"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarClock, CircleCheck, ClipboardList, Inbox, Recycle, Scale, UserCog, Users, Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ChartCard, ChartEmpty, COLORS, monthName, tooltipStyle } from "@/components/chart-card";

function MonthlyChart({ data, dataKey, name, color, emptyMessage }) {
  if (data.every((item) => !item[dataKey])) {
    return <ChartEmpty message={emptyMessage} />;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" />
        <YAxis allowDecimals={false} width={48} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} />
        <Bar dataKey={dataKey} name={name} fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function DonutChart({ data, dataKey, emptyMessage }) {
  if (!data.some((item) => item[dataKey] > 0)) {
    return <ChartEmpty message={emptyMessage} />;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey={dataKey} nameKey="name" innerRadius="45%" outerRadius="75%" />
        <Tooltip {...tooltipStyle} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

// columns: [{ key, label }]. The first column is used as the card title on small screens.
function StatsTable({ title, columns, rows }) {
  const [titleColumn, ...otherColumns] = columns;

  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-bold">{title}</h2>

      {rows.length === 0 ? (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">No data yet.</p>
      ) : (
        <>
          {/* Small screens: one card per row */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((row, index) => (
              <div key={index} className="min-w-0 space-y-2 rounded-xl border bg-card p-4">
                <p className="font-semibold break-words">{row[titleColumn.key]}</p>
                <dl className="space-y-1 text-sm">
                  {otherColumns.map((column) => (
                    <div key={column.key} className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">{column.label}</dt>
                      <dd className="text-right break-words">{row[column.key]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          {/* Large screens: table */}
          <div className="hidden lg:block">
            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column.key}>{column.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index}>
                      {columns.map((column) => (
                        <td key={column.key}>{row[column.key]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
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
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => (
            <div key={number} className="h-32 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  const { totals } = stats;
  const cards = [
    { label: "Total customers", value: totals.customers, icon: Users },
    { label: "Total operators", value: totals.operators, icon: UserCog },
    { label: "Total collection requests", value: totals.requests, icon: ClipboardList },
    { label: "Pending requests", value: totals.pending, icon: Inbox },
    { label: "Scheduled pickups", value: totals.scheduled, icon: CalendarClock },
    { label: "Completed requests", value: totals.completed, icon: CircleCheck },
    { label: "Total waste collected", value: `${totals.collectedWeight} kg`, icon: Scale },
    { label: "Total recycled waste", value: `${totals.recycledWeight} kg`, icon: Recycle },
    { label: "Total revenue", value: formatMoney(totals.revenue), icon: Wallet },
  ];

  const monthly = stats.monthly.map((item) => ({ ...item, name: monthName(item.month) }));
  const categories = stats.categories.map((item, index) => ({
    ...item,
    fill: COLORS[index % COLORS.length],
  }));
  // Fixed colours, so "recycled" is always the green one
  const recycling = [
    { name: "Recycled", weight: stats.recycling.recyclable, fill: "var(--success)" },
    { name: "Non-recycled", weight: stats.recycling.nonRecyclable, fill: "var(--muted-foreground)" },
  ];
  const statuses = stats.statuses.map((item) => ({
    name: item.status.replaceAll("_", " "),
    count: item.count,
  }));

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Requests, revenue and recycling across the platform.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="min-w-0 space-y-2 rounded-xl border bg-card p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
              <card.icon className="size-5" aria-hidden="true" />
            </div>
            <p className="text-xl font-bold break-words sm:text-2xl">{card.value}</p>
            <p className="text-sm text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Monthly collection requests">
          <MonthlyChart data={monthly} dataKey="requests" name="Requests" color={COLORS[0]} emptyMessage="No requests yet." />
        </ChartCard>
        <ChartCard title="Monthly revenue (BDT)">
          <MonthlyChart data={monthly} dataKey="revenue" name="Revenue (BDT)" color={COLORS[3]} emptyMessage="No payments yet." />
        </ChartCard>
        <ChartCard title="Monthly collected waste (kg)">
          <MonthlyChart data={monthly} dataKey="weight" name="Weight (kg)" color={COLORS[1]} emptyMessage="No collected waste yet." />
        </ChartCard>
        <ChartCard title="Request status distribution">
          {statuses.every((item) => !item.count) ? (
            <ChartEmpty message="No requests yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statuses} layout="vertical">
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={120} interval={0} tick={{ fontSize: 11 }} />
                <Tooltip {...tooltipStyle} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="count" name="Requests" fill={COLORS[0]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
        <ChartCard title="Waste category distribution (kg)">
          <DonutChart data={categories} dataKey="weight" emptyMessage="No collected waste yet." />
        </ChartCard>
        <ChartCard title="Recycled vs non-recycled (kg)">
          <DonutChart data={recycling} dataKey="weight" emptyMessage="No processed waste yet." />
        </ChartCard>
      </div>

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
    </main>
  );
}