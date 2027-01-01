"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Factory,
  LayoutDashboard,
  MapPin,
  Menu,
  Recycle,
  Tags,
  Truck,
  User,
  Users,
} from "lucide-react";
import NotificationBell from "@/components/notification-bell";

// The first link of each list is the overview page.
const SIDEBAR_LINKS = {
  CUSTOMER: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/request-pickup", label: "Request pickup", icon: Truck },
    { href: "/dashboard/requests", label: "My requests", icon: ClipboardList },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/assistant", label: "AI Assistant", icon: Bot },
    { href: "/dashboard/profile", label: "Profile", icon: User },
  ],
  OPERATOR: [
    { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/operator/requests", label: "Assigned requests", icon: ClipboardList },
    { href: "/operator/recycling", label: "Recycling", icon: Recycle },
    { href: "/operator/profile", label: "Profile", icon: User },
  ],
  ADMIN: [
    { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/requests", label: "Requests", icon: ClipboardList },
    { href: "/admin/categories", label: "Categories", icon: Tags },
    { href: "/admin/areas", label: "Areas", icon: MapPin },
    { href: "/admin/operators", label: "Operators", icon: Users },
    { href: "/admin/recycling-centers", label: "Recycling centres", icon: Factory },
    { href: "/admin/profile", label: "Profile", icon: User },
  ],
};

const PANEL_NAMES = {
  CUSTOMER: "Customer panel",
  OPERATOR: "Operator panel",
  ADMIN: "Admin panel",
};

export default function DashboardShell({ role, children }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const links = SIDEBAR_LINKS[role];

  // The overview link matches only itself; other links also match their sub-pages.
  function isActiveLink(link, index) {
    if (pathname === link.href) return true;
    return index > 0 && pathname.startsWith(`${link.href}/`);
  }

  const currentLink = links.find(isActiveLink);

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b bg-card md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <button
          type="button"
          className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium md:hidden"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
        >
          <Menu className="size-4" aria-hidden="true" />
          {currentLink?.label || "Dashboard menu"}
          <ChevronDown
            className={`ml-auto size-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        {/* top-16 keeps the sidebar below the sticky navbar. */}
        <nav
          aria-label={PANEL_NAMES[role]}
          className={`${isOpen ? "flex" : "hidden"} flex-col gap-1 p-3 md:sticky md:top-16 md:flex md:max-h-[calc(100vh-4rem)] md:overflow-y-auto`}
        >
          <p className="hidden px-3 pt-2 pb-3 font-heading font-semibold md:block">{PANEL_NAMES[role]}</p>
          {links.map((link, index) => {
            const Icon = link.icon;
            const isActive = isActiveLink(link, index);

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="min-w-0 flex-1 p-4 md:p-6">
        <div className="mb-2 flex justify-end">
          <NotificationBell role={role} />
        </div>
        {children}
      </div>
    </div>
  );
}