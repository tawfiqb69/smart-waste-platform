"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import StatusScreen from "@/components/status-screen";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";

const Loading = () => (
  <StatusScreen icon={LoaderCircle} spin title="Checking your payment" message="Please wait a moment." />
);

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

  if (!sessionId) {
    return (
      <StatusScreen icon={CircleAlert} title="No payment to check" message="Open your requests to see their payment status.">
        <Link href="/dashboard/requests" className={buttonVariants()}>My requests</Link>
      </StatusScreen>
    );
  }

  if (!result) return <Loading />;

  const link = (
    <Link
      href={result.requestId ? `/dashboard/requests/${result.requestId}` : "/dashboard/requests"}
      className={buttonVariants({ variant: result.paid ? "default" : "outline" })}
    >
      {result.requestId ? "View request" : "My requests"}
    </Link>
  );

  if (result.paid) {
    return (
      <StatusScreen
        icon={CircleCheck}
        success
        title="Payment successful"
        message={`${formatMoney(result.amount)} paid for ${result.requestNumber}`}
      >
        {link}
      </StatusScreen>
    );
  }

  return (
    <StatusScreen
      icon={CircleAlert}
      title="Payment not confirmed"
      message={result.error || "Stripe has not confirmed this payment yet."}
    >
      <Button onClick={retry}>Check again</Button>
      {link}
    </StatusScreen>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PaymentResult />
    </Suspense>
  );
}