import Link from "next/link";

// Temporary page. The real dashboard comes later.
export default function AdminDashboardPage() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-semibold">Admin dashboard</h1>
      <Link href="/" className="underline">Go to home</Link>
    </main>
  );
}