"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusinessIcon,
  GlobeIcon,
  ListFilterIcon,
  SendIcon,
  SettingsIcon,
  ShieldIcon,
  UserIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Jobb", icon: BriefcaseBusinessIcon },
  { href: "/applications", label: "Sökta jobb", icon: SendIcon },
  { href: "/profiles", label: "Sökprofiler", icon: ListFilterIcon },
  { href: "/job-sites", label: "Jobbsidor", icon: GlobeIcon },
  { href: "/profile", label: "Om mig", icon: UserIcon },
  { href: "/settings", label: "Inställningar", icon: SettingsIcon },
] as const;

const adminItem = { href: "/admin", label: "Admin", icon: ShieldIcon } as const;

type AppNavigationProps = {
  /** Lodrät i mobilmenyn, vågrät i sidhuvudet. */
  orientation?: "horizontal" | "vertical";
  className?: string;
  /** Visar fliken Admin. Bara kosmetik: /admin kontrollerar rollen själv. */
  isAdmin?: boolean;
};

export function AppNavigation({
  orientation = "horizontal",
  className,
  isAdmin = false,
}: AppNavigationProps) {
  const pathname = usePathname();
  const links = isAdmin ? [...items, adminItem] : items;

  return (
    <nav
      className={cn(
        "app-navigation",
        orientation === "vertical" && "app-navigation-vertical",
        className,
      )}
      aria-label="Huvudmeny"
    >
      {links.map(({ href, label, icon: Icon }) => {
        // Undersidor som /profiles/<id> markerar sin huvudsida.
        const active = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("app-navigation-link", active && "is-active")}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
