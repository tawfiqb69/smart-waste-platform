import Link from "next/link";

export default function AccessDeniedPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-2xl font-semibold">Access denied</h1>
      <p>You do not have permission to open this page.</p>
      <Link href="/" className="underline">Go to home</Link>
    </main>
  );
}