"use client";

import Link from "next/link";
import StatusScreen from "@/components/status-screen";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ reset }) {
  return (
    <StatusScreen
      code="500"
      title="Something went wrong"
      message="We could not load this page. Please try again."
    >
      <Button onClick={() => reset()}>Try again</Button>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        Go to home
      </Link>
    </StatusScreen>
  );
}