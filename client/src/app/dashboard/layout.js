import DashboardShell from "@/components/dashboard-shell";

export default function CustomerLayout({ children }) {
  return <DashboardShell role="CUSTOMER">{children}</DashboardShell>;
}