import { CreditCard, Recycle, Send, Truck } from "lucide-react";

const STEPS = [
  { icon: Send, text: "Request a pickup" },
  { icon: Truck, text: "We collect and weigh your waste" },
  { icon: CreditCard, text: "Pay the final fee online" },
  { icon: Recycle, text: "Your waste is sorted and recycled" },
];

// Shared layout for the login and register pages
export default function AuthShell({ title, text, children }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border bg-card lg:grid-cols-2">
        {/* Side panel: desktop only */}
        <aside className="hidden flex-col justify-center gap-8 bg-primary p-10 text-primary-foreground lg:flex">
          <p className="font-heading text-2xl font-bold">From your door to recycling</p>
          <ol className="space-y-5">
            {STEPS.map(({ icon: Icon, text: step }) => (
              <li key={step} className="flex items-center gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary-foreground/40">
                  <Icon className="size-5" />
                </span>
                {step}
              </li>
            ))}
          </ol>
        </aside>

        <div className="p-6 sm:p-10">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-2 mb-6 text-sm text-muted-foreground">{text}</p>
          {children}
        </div>
      </div>
    </main>
  );
}