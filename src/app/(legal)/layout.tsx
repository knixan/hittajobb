import { PublicHeader } from "@/components/app/public-header";
import { SiteFooter } from "@/components/app/site-footer";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="landing-surface flex flex-1 flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-2 sm:px-8">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
