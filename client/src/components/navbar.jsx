"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { DASHBOARD_PATHS, NAV_LINKS } from "@/lib/site";
import { buttonVariants } from "@/components/ui/button";
import Logo from "@/components/logo";
import UserMenu from "@/components/user-menu";
import ThemeToggle from "@/components/theme-toggle";

export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  // Logged-in users also get a Dashboard link for their own role.
  const links = user
    ? [...NAV_LINKS, { href: DASHBOARD_PATHS[user.role] || "/", label: "Dashboard" }]
    : NAV_LINKS;

  function linkClass(href) {
    const isActive = pathname === href;
    return `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "bg-accent text-primary"
        : "text-muted-foreground hover:bg-muted hover:text-foreground"
    }`;
  }

  function closeMenu() {
    setIsOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={linkClass(link.href)}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {/* While the session loads, show a placeholder to avoid flashing Login. */}
          {isPending ? (
            <div className="size-8 animate-pulse rounded-full bg-muted" />
          ) : user ? (
            <UserMenu user={user} />
          ) : (
            <div className="hidden gap-2 md:flex">
              <Link href="/login" className={buttonVariants({ variant: "outline" })}>
                Login
              </Link>
              <Link href="/register" className={buttonVariants()}>
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            className="cursor-pointer rounded-lg p-2 hover:bg-muted md:hidden"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {isOpen && (
        <div className="flex animate-in flex-col gap-1 border-t px-4 py-3 duration-200 fade-in slide-in-from-top-2 motion-reduce:animate-none md:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={linkClass(link.href)}
              aria-current={pathname === link.href ? "page" : undefined}
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ))}

          {!isPending && !user && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link href="/login" className={buttonVariants({ variant: "outline" })} onClick={closeMenu}>
                Login
              </Link>
              <Link href="/register" className={buttonVariants()} onClick={closeMenu}>
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}