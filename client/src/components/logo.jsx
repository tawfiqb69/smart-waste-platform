import Link from "next/link";
import { Recycle } from "lucide-react";
import { SITE_NAME } from "@/lib/site";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
      <Recycle className="size-6" aria-hidden="true" />
      {SITE_NAME}
    </Link>
  );
}