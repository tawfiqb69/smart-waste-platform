import { redirect } from "next/navigation";
import { getDashboardPath, getUser } from "@/lib/guard";

// Sends each user to the dashboard for their role.
export default async function AfterLoginPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  redirect(getDashboardPath(user.role));
}