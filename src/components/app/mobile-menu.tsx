"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type MobileMenuProps = {
  children: React.ReactNode;
  /** Klasser på menyknappen, t.ex. `md:hidden` för att dölja den på stora skärmar. */
  className?: string;
};

/** Hamburgermeny för små skärmar. Innehållet glider in från höger. */
export function MobileMenu({ children, className }: MobileMenuProps) {
  const pathname = usePathname();
  // Menyn minns sidan den öppnades på, så att den stängs när man byter sida.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  function closeOnLinkClick(event: React.MouseEvent<HTMLDivElement>) {
    // Även länkar till ett ankare på samma sida (/#vanliga-fragor) stänger menyn.
    if (event.target instanceof Element && event.target.closest("a")) {
      setOpenOn(null);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => setOpenOn(nextOpen ? pathname : null)}
    >
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Öppna menyn"
            className={className}
          />
        }
      >
        <MenuIcon aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="gap-2">
        <SheetHeader>
          <SheetTitle>Meny</SheetTitle>
        </SheetHeader>
        <div
          className="flex flex-col gap-4 px-4 pb-6"
          onClick={closeOnLinkClick}
        >
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
