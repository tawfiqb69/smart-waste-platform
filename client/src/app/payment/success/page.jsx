"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";

const Loading = () => <p className="animate-pulse text-center">Checking your payment...</p>;

function PaymentResult() {
  const sessionId = useSearchParams().get("session_id");
  const [result, setResult] = useState(null);
  const [tryCount, setTryCount] = useState(0);

  useEffect(() => {
    if (!sessionId) return;
    let ignore = false;

    apiFetch("/api/payments/verify", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    })
      .then((response) => {
        if (!ignore) setResult(response.data);
      })
      .catch((error) => {
        if (!ignore) setResult({ error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [sessionId, tryCount]);

  function retry() {
    setResult(null);
    setTryCount(tryCount + 1);
  }

  if (!sessionId) return <p className="text-center">No payment to check.</p>;
  if (!result) return <Loading />;

  return (
    <div className="space-y-4 text-center">
      {result.paid ? (
        <>
          <h1 className="text-2xl font-semibold text-emerald-600">Payment successful</h1>
          <p>
            {formatMoney(result.amount)} paid for {result.requestNumber}
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Payment not confirmed</h1>
          <p role="alert">{result.error || "Stripe has not confirmed this payment yet."}</p>
          <Button onClick={retry}>Check again</Button>
        </>
      )}
      <p>
        <Link
          href={result.requestId ? `/dashboard/requests/${result.requestId}` : "/dashboard/requests"}
          className="underline"
        >
          {result.requestId ? "View request" : "My requests"}
        </Link>
      </p>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <Suspense fallback={<Loading />}>
        <PaymentResult />
      </Suspense>
    </main>
  );
}