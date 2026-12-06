"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusinessIcon,
  GlobeIcon,
  ListFilterIcon,
  SettingsIcon,
  UserIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Jobb", icon: BriefcaseBusinessIcon },
  { href: "/profiles", label: "Sökprofiler", icon: ListFilterIcon },
  { href: "/job-sites", label: "Jobbsidor", icon: GlobeIcon },
  { href: "/profile", label: "Om mig", icon: UserIcon },
  { href: "/settings", label: "Inställningar", icon: SettingsIcon },
] as const;

export function AppNavigation() {
  const pathname = usePathname();

  return (
    <nav className="app-navigation" aria-label="Huvudmeny">
      {items.map(({ href, label, icon: Icon }) => {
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
