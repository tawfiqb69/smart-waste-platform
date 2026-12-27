import Link from "next/link";
import StatusScreen from "@/components/status-screen";
import { buttonVariants } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <StatusScreen
      code="401"
      title="Please log in"
      message="You need to log in to see this page."
    >
      <Link href="/login" className={buttonVariants()}>
        Login
      </Link>
    </StatusScreen>
  );
}