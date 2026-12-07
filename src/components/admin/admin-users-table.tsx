import type { ReactNode } from "react";
import Link from "next/link";
import { SearchIcon, UsersIcon } from "lucide-react";

import { UserActionsMenu } from "@/components/admin/user-actions-menu";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AdminUserRow } from "@/data/admin";
import { hasAdminRole } from "@/lib/admin";
import { cn, formatDateTime } from "@/lib/utils";

const number = new Intl.NumberFormat("sv-SE");

type AdminUsersTableProps = {
  users: AdminUserRow[];
  total: number;
  page: number;
  pageCount: number;
  query: string;
  currentUserId: string;
  /** Utan e-post kan ingen verifiera sig, så märket säger inget. */
  showVerification: boolean;
};

function pageHref(query: string, page: number) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/admin?${search}` : "/admin";
}

/** Alla användare med sök och sidbläddring. Bara kontouppgifter och antal. */
export function AdminUsersTable({
  users,
  total,
  page,
  pageCount,
  query,
  currentUserId,
  showVerification,
}: AdminUsersTableProps) {
  return (
    <Card>
      <CardHeader>
        <UsersIcon
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <CardTitle>Användare</CardTitle>
        <CardDescription>
          {query
            ? `${number.format(total)} träffar på ”${query}”.`
            : `${number.format(total)} konton, nyast först.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          action="/admin"
          role="search"
          className="flex max-w-md items-center gap-2"
        >
          <label htmlFor="admin-user-search" className="sr-only">
            Sök på namn eller e-post
          </label>
          <Input
            id="admin-user-search"
            name="q"
            type="search"
            defaultValue={query}
            maxLength={100}
            placeholder="Sök på namn eller e-post"
          />
          <Button type="submit" variant="outline">
            <SearchIcon data-icon="inline-start" aria-hidden="true" />
            Sök
          </Button>
          {query ? (
            <Link
              href="/admin"
              className={buttonVariants({ variant: "ghost" })}
            >
              Rensa
            </Link>
          ) : null}
        </form>

        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {query
              ? "Inga användare matchar sökningen."
              : "Inga användare ännu."}
          </p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-3xl text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Användare
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Registrerad
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Senast aktiv
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Sökprofiler
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    AI-anrop 30 d
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Gemini
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    <span className="sr-only">Åtgärder</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isAdmin = hasAdminRole(user.role);
                  const isYou = user.id === currentUserId;

                  return (
                    <tr
                      key={user.id}
                      className={cn(
                        "border-b border-border align-top last:border-0",
                        user.banned && "bg-destructive/5",
                      )}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex flex-col gap-1">
                          <span className="flex flex-wrap items-center gap-1.5 font-medium">
                            {user.name}
                            {isYou ? (
                              <Badge variant="secondary">Du</Badge>
                            ) : null}
                            {isAdmin ? <Badge>Admin</Badge> : null}
                            {user.banned ? (
                              <Badge variant="destructive">Spärrad</Badge>
                            ) : null}
                            {showVerification && !user.emailVerified ? (
                              <Badge variant="outline">Ej verifierad</Badge>
                            ) : null}
                          </span>
                          <span className="text-muted-foreground">
                            {user.email}
                          </span>
                          {user.banned && user.banReason ? (
                            <span className="text-xs text-muted-foreground">
                              Anledning: {user.banReason}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">
                        {formatDateTime(user.createdAt)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">
                        {user.lastActiveAt
                          ? formatDateTime(user.lastActiveAt)
                          : "–"}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">
                        {number.format(user.searchProfiles)}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">
                        {number.format(user.aiRequestsLast30Days)}
                      </td>
                      <td className="py-3 pr-4">
                        {user.hasGeminiKey ? "Ja" : "Nej"}
                      </td>
                      <td className="py-3 text-right">
                        {isYou ? null : (
                          <UserActionsMenu
                            user={{
                              id: user.id,
                              name: user.name,
                              email: user.email,
                              isAdmin,
                              banned: user.banned,
                            }}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pageCount > 1 ? (
          <nav
            aria-label="Sidor i användarlistan"
            className="flex items-center justify-between gap-4 text-sm"
          >
            <PageLink href={pageHref(query, page - 1)} disabled={page <= 1}>
              Föregående
            </PageLink>
            <span className="text-muted-foreground">
              Sida {page} av {pageCount}
            </span>
            <PageLink
              href={pageHref(query, page + 1)}
              disabled={page >= pageCount}
            >
              Nästa
            </PageLink>
          </nav>
        ) : null}
      </CardContent>
    </Card>
  );
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: ReactNode;
}) {
  if (disabled) {
    return (
      <span
        aria-disabled="true"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "pointer-events-none opacity-50",
        )}
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      {children}
    </Link>
  );
}
