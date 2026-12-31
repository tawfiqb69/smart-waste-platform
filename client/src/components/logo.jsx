import Link from "next/link";
import { Recycle } from "lucide-react";
import { SITE_NAME } from "@/lib/site";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-heading text-lg font-semibold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Recycle className="size-5" aria-hidden="true" />
      </span>
      {SITE_NAME}
    </Link>
  );
}