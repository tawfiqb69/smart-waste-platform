import { requireRole } from "@/lib/guard";

export default async function CustomerLayout({ children }) {
  await requireRole("CUSTOMER");
  return children;
}