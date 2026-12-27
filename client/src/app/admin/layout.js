import DashboardShell from "@/components/dashboard-shell";

export default function AdminLayout({ children }) {
  return <DashboardShell role="ADMIN">{children}</DashboardShell>;
}