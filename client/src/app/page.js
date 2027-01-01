import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  CircleCheck,
  CreditCard,
  House,
  Leaf,
  Plus,
  Recycle,
  Send,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import HomeCategories from "@/components/home-categories";
import Reveal from "@/components/reveal";
import { buttonVariants } from "@/components/ui/button";

const BENEFITS = [
  { icon: Truck, title: "Doorstep pickup", text: "Choose a date and time that suit you." },
  { icon: Wallet, title: "Fair pricing", text: "You pay by the actual weight collected." },
  { icon: ShieldCheck, title: "Secure payment", text: "Pay online through a trusted gateway." },
  { icon: Leaf, title: "Less pollution", text: "Your waste is sorted for recycling." },
];

const STEPS = [
  { icon: Send, title: "Submit a request", text: "Select waste types and pickup details." },
  { icon: CircleCheck, title: "Admin approves", text: "An operator is assigned to you." },
  { icon: Truck, title: "We collect", text: "The operator weighs your waste." },
  { icon: CreditCard, title: "You pay", text: "Pay the final collection fee online." },
  { icon: Recycle, title: "We recycle", text: "Waste is sorted and processed." },
];

const TIPS = [
  { title: "Reduce", text: "Buy only what you need and avoid single-use items." },
  { title: "Reuse", text: "Repair, donate or repurpose before throwing away." },
  { title: "Recycle", text: "Keep recyclables clean, dry and separated." },
];

const AUDIENCES = [
  { icon: House, title: "Households", text: "Clear out paper, plastic, glass and more from home." },
  { icon: Building2, title: "Businesses", text: "Keep shops and offices clean with scheduled pickups." },
];

const FAQS = [
  {
    question: "How is the fee calculated?",
    answer: "The actual weight of each category is multiplied by its price per kg.",
  },
  {
    question: "When do I pay?",
    answer: "After the waste is collected and the final fee is ready.",
  },
  {
    question: "Can I cancel a request?",
    answer: "Yes, at any time before the waste is collected.",
  },
];

// Shared heading and spacing for every section below the hero
function Section({ title, text, muted, children }) {
  return (
    <section className={muted ? "bg-muted/50" : undefined}>
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-20">
        <div className="mb-10 max-w-2xl">
          <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
          {text && <p className="mt-3 text-muted-foreground">{text}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      {/* 1. Hero */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 sm:py-24 lg:grid-cols-2">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Smart waste collection for a cleaner tomorrow
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            Request a pickup from your home or business. We collect, sort and recycle.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/request-pickup" className={buttonVariants({ size: "lg" })}>
              Request Waste Pickup
            </Link>
            <Link href="/services" className={buttonVariants({ size: "lg", variant: "outline" })}>
              Explore Services
            </Link>
          </div>
        </div>
        <div className="rounded-3xl border bg-card p-4 sm:p-6">
          <Image
            src="/hero.svg"
            alt="A collection truck beside recycling bins"
            width={600}
            height={450}
            priority
            className="h-auto w-full"
          />
        </div>
      </section>

      {/* 2. Categories from the database */}
      <Section title="Waste Categories" text="See what we collect from your door." muted>
        <HomeCategories />
      </Section>

      {/* 3. How it works: the collection journey */}
      <Section title="How It Works" text="Follow your waste from request to recycling.">
        <Reveal>
          <ol className="grid gap-8 lg:grid-cols-5 lg:gap-4">
            {STEPS.map(({ icon: Icon, title, text }, index) => {
              const isLast = index === STEPS.length - 1;
              return (
                <li key={title} className="relative flex gap-4 lg:flex-col">
                  {/* Line to the next step: vertical on mobile, horizontal on desktop */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute top-12 -bottom-8 left-6 w-px bg-input lg:top-6 lg:bottom-auto lg:left-12 lg:h-px lg:w-[calc(100%-2rem)]"
                    />
                  )}
                  <span
                    className={`flex size-12 shrink-0 items-center justify-center rounded-full border-2 ${
                      isLast
                        ? "border-success bg-success text-success-foreground"
                        : "border-primary bg-card text-primary"
                    }`}
                  >
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">
                      {index + 1}. {title}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </Section>

      {/* 4. Why choose us */}
      <Section title="Why Choose Us?" muted>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="border-t-2 border-primary/30 pt-5">
              <Icon className="mb-4 size-7 text-primary" />
              <h3 className="mb-1 font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* 5. Recycling awareness */}
      <Section
        title="Recycle Smarter"
        text="Waste thrown in the wrong place pollutes soil and water. Small daily habits help."
      >
        <div className="grid divide-y divide-success/30 rounded-2xl border border-success/30 bg-success/10 md:grid-cols-3 md:divide-x md:divide-y-0">
          {TIPS.map((tip) => (
            <div key={tip.title} className="p-6 sm:p-8">
              <h3 className="mb-2 text-xl font-bold text-success">{tip.title}</h3>
              <p className="text-sm">{tip.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* 6. Extra: who we serve */}
      <Section title="Who We Serve" muted>
        <div className="grid gap-6 md:grid-cols-2">
          {AUDIENCES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-4 rounded-2xl border bg-card p-6">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                <Icon className="size-6" />
              </span>
              <div>
                <h3 className="mb-1 font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* 7. Extra: FAQ */}
      <Section title="Frequently Asked Questions">
        <div className="max-w-3xl divide-y border-y">
          {FAQS.map((faq) => (
            <details key={faq.question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                {faq.question}
                <Plus className="size-5 shrink-0 text-primary transition-transform group-open:rotate-45" />
              </summary>
              <p className="pb-4 text-sm text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}