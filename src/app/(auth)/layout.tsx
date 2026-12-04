import Link from "next/link";
import { SearchIcon } from "lucide-react";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-12">
      <Link className="flex items-center gap-2 font-medium" href="/">
        <SearchIcon aria-hidden="true" className="size-5" />
        Hitta jobb
      </Link>
      {children}
    </main>
  );
}
