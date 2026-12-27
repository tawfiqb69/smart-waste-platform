import Link from "next/link";

// Temporary page. The real dashboard comes later.
export default function CustomerDashboardPage() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-semibold">Customer dashboard</h1>
      <Link href="/" className="underline">Go to home</Link>
    </main>
  );
}