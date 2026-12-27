import { requireRole } from "@/lib/guard";

export default async function AdminLayout({ children }) {
  await requireRole("ADMIN");
  return children;
}