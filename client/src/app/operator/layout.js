import DashboardShell from "@/components/dashboard-shell";

export default function OperatorLayout({ children }) {
  return <DashboardShell role="OPERATOR">{children}</DashboardShell>;
}