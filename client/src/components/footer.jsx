import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { NAV_LINKS, SITE_NAME } from "@/lib/site";
import Logo from "@/components/logo";

const SOCIAL_LINKS = [
  { href: "https://www.facebook.com", label: "Facebook" },
  { href: "https://x.com", label: "X" },
  { href: "https://www.linkedin.com", label: "LinkedIn" },
];

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-primary";

// Refreshes the list at most once a minute. An error just shows no names.
async function getCategories() {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`, {
      next: { revalidate: 60 },
    });
    const result = await response.json();
    return result.success ? result.data.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export default async function Footer() {
  const categories = await getCategories();

  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Request waste pickup, track each collection and see what gets recycled.
          </p>
          <div className="flex flex-wrap gap-2">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-full border px-3 py-1 hover:border-primary ${linkClass}`}
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-start gap-2.5">
          <h2 className="font-semibold">Quick links</h2>
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass}>
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col items-start gap-2.5">
          <h2 className="font-semibold">Waste categories</h2>
          {categories.map((category) => (
            <Link key={category._id} href="/waste-categories" className={linkClass}>
              {category.name}
            </Link>
          ))}
          <Link href="/waste-categories" className={linkClass}>
            All waste categories
          </Link>
        </div>

        <div className="flex flex-col items-start gap-2.5">
          <h2 className="font-semibold">Contact us</h2>
          <a href="mailto:support@ecocollect.com" className={`flex items-center gap-2 break-all ${linkClass}`}>
            <Mail className="size-4 shrink-0" aria-hidden="true" /> support@ecocollect.com
          </a>
          <a href="tel:01700000000" className={`flex items-center gap-2 ${linkClass}`}>
            <Phone className="size-4 shrink-0" aria-hidden="true" /> 01700000000
          </a>
        </div>
      </div>

      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
          <div className="flex gap-4">
            <Link href="/privacy" className={linkClass}>
              Privacy Policy
            </Link>
            <Link href="/terms" className={linkClass}>
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}