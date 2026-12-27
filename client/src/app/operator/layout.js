import { requireRole } from "@/lib/guard";

export default async function OperatorLayout({ children }) {
  await requireRole("OPERATOR");
  return children;
}