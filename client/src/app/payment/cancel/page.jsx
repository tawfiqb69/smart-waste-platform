import Link from "next/link";

export default async function PaymentCancelPage({ searchParams }) {
  const { request_id: requestId } = await searchParams;
  const href = requestId
    ? `/dashboard/requests/${encodeURIComponent(requestId)}`
    : "/dashboard/requests";

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Payment cancelled</h1>
      <p>The payment was not completed. You can try again from your request.</p>
      <Link href={href} className="underline">
        Back to request
      </Link>
    </main>
  );
}