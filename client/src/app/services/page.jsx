import Link from "next/link";
import { Building2, House, Recycle } from "lucide-react";
import HomeCategories from "@/components/home-categories";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Our Services | EcoCollect",
};

const SERVICES = [
  { icon: House, title: "Household Pickup", text: "We collect sorted waste from your doorstep." },
  { icon: Building2, title: "Business Pickup", text: "Scheduled collection for shops and offices." },
  { icon: Recycle, title: "Sorting and Recycling", text: "Collected waste is sorted and processed." },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-14 px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Our Services</h1>
        <p className="mt-2 text-muted-foreground">
          Waste collection for homes and businesses.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {SERVICES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="h-full rounded-xl border bg-card p-6 text-center">
            <Icon className="mx-auto mb-4 size-10 text-emerald-600" />
            <h2 className="mb-2 font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="mb-8 text-center text-2xl font-bold">What We Collect</h2>
        <HomeCategories />
      </div>

      <div className="text-center">
        <Link href="/dashboard/request-pickup" className={buttonVariants({ size: "lg" })}>
          Request Pickup
        </Link>
      </div>
    </div>
  );
}