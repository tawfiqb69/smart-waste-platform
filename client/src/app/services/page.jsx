import Link from "next/link";
import { Building2, House, Recycle } from "lucide-react";
import HomeCategories from "@/components/home-categories";
import PageHeader from "@/components/page-header";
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
    <>
      <PageHeader title="Our Services" text="Waste collection for homes and businesses." />

      <div className="mx-auto w-full max-w-6xl space-y-16 px-4 py-12">
        <div className="grid gap-6 md:grid-cols-3">
          {SERVICES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="h-full rounded-2xl border bg-card p-6">
              <span className="mb-4 flex size-12 items-center justify-center rounded-xl bg-success/10 text-success">
                <Icon className="size-6" />
              </span>
              <h2 className="mb-2 font-semibold">{title}</h2>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>

        <div>
          <h2 className="mb-8 text-2xl font-bold">What We Collect</h2>
          <HomeCategories />
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl font-bold">Ready to clear your waste?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose your categories and a pickup date.
            </p>
          </div>
          <Link href="/dashboard/request-pickup" className={buttonVariants({ size: "lg" })}>
            Request Pickup
          </Link>
        </div>
      </div>
    </>
  );
}