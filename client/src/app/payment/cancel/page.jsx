import Link from "next/link";
import { CircleX } from "lucide-react";
import StatusScreen from "@/components/status-screen";
import { buttonVariants } from "@/components/ui/button";

export default async function PaymentCancelPage({ searchParams }) {
  const { request_id: requestId } = await searchParams;
  const href = requestId
    ? `/dashboard/requests/${encodeURIComponent(requestId)}`
    : "/dashboard/requests";

  return (
    <StatusScreen
      icon={CircleX}
      title="Payment cancelled"
      message="The payment was not completed. You can try again from your request."
    >
      <Link href={href} className={buttonVariants()}>Back to request</Link>
    </StatusScreen>
  );
}