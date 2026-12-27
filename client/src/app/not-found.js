import Link from "next/link";
import StatusScreen from "@/components/status-screen";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title="Page not found"
      message="The page you are looking for does not exist or has moved."
    >
      <Link href="/" className={buttonVariants()}>
        Go to home
      </Link>
    </StatusScreen>
  );
}