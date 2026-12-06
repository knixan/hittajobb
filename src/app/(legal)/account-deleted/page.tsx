import type { Metadata } from "next";

import { AccountDeleted } from "@/components/legal/account-deleted";

export const metadata: Metadata = {
  title: "Kontot är raderat",
};

export default function AccountDeletedPage() {
  return <AccountDeleted />;
}
