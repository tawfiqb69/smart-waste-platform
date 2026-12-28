import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  CircleCheck,
  CreditCard,
  House,
  Leaf,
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

function Section({ title, muted, children }) {
  return (
    <section className={muted ? "bg-muted/50" : undefined}>
      <Reveal className="mx-auto w-full max-w-6xl px-4 py-16">
        <h2 className="mb-10 text-center text-2xl font-bold sm:text-3xl">{title}</h2>
        {children}
      </Reveal>
    </section>
  );
}

function InfoCard({ icon: Icon, title, text }) {
  return (
    <div className="h-full rounded-xl border bg-card p-6 text-center">
      {Icon && <Icon className="mx-auto mb-4 size-10 text-emerald-600" />}
      <h3 className="mb-2 font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {/* 1. Hero */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2">
        <div className="space-y-6 text-center lg:text-left">
          <h1 className="text-4xl font-bold sm:text-5xl">
            Smart waste collection for a cleaner tomorrow
          </h1>
          <p className="text-lg text-muted-foreground">
            Request a pickup from your home or business. We collect, sort and recycle.
          </p>
          <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href="/dashboard/request-pickup" className={buttonVariants({ size: "lg" })}>
              Request Waste Pickup
            </Link>
            <Link href="/services" className={buttonVariants({ size: "lg", variant: "outline" })}>
              Explore Services
            </Link>
          </div>
        </div>
        <Image
          src="/hero.svg"
          alt="A collection truck beside recycling bins"
          width={600}
          height={450}
          priority
          className="h-auto w-full"
        />
      </section>

      {/* 2. Categories from the database */}
      <Section title="Waste Categories" muted>
        <HomeCategories />
      </Section>

      {/* 3. Why choose us */}
      <Section title="Why Choose Us?">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((item) => (
            <InfoCard key={item.title} {...item} />
          ))}
        </div>
      </Section>

      {/* 4. How it works */}
      <Section title="How It Works" muted>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, index) => (
            <InfoCard key={step.title} {...step} title={`${index + 1}. ${step.title}`} />
          ))}
        </div>
      </Section>

      {/* 5. Recycling awareness */}
      <Section title="Recycle Smarter">
        <p className="mx-auto mb-8 max-w-2xl text-center text-muted-foreground">
          Waste thrown in the wrong place pollutes soil and water. Small daily habits help.
        </p>
        <div className="grid gap-6 md:grid-cols-3">
          {TIPS.map((tip) => (
            <InfoCard key={tip.title} {...tip} />
          ))}
        </div>
      </Section>

      {/* 6. Extra: who we serve */}
      <Section title="Who We Serve" muted>
        <div className="grid gap-6 md:grid-cols-2">
          {AUDIENCES.map((item) => (
            <InfoCard key={item.title} {...item} />
          ))}
        </div>
      </Section>

      {/* 7. Extra: FAQ */}
      <Section title="Frequently Asked Questions">
        <div className="mx-auto max-w-2xl space-y-3">
          {FAQS.map((faq) => (
            <details key={faq.question} className="rounded-xl border bg-card p-4">
              <summary className="cursor-pointer font-medium">{faq.question}</summary>
              <p className="mt-2 text-sm text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}