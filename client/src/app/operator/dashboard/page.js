import Link from "next/link";

// Temporary page. The real dashboard comes later.
export default function OperatorDashboardPage() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-semibold">Operator dashboard</h1>
      <Link href="/" className="underline">Go to home</Link>
    </main>
  );
}