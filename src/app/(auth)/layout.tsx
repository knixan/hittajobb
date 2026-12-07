import { PublicHeader } from "@/components/app/public-header";
import { SiteFooter } from "@/components/app/site-footer";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="landing-surface flex flex-1 flex-col">
      <PublicHeader />
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-12 pt-4">
        {children}
      </main>
      <SiteFooter compact />
    </div>
  );
}
