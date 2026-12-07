"use client";

import { useState, useTransition, type FormEvent } from "react";
import {
  BanIcon,
  EllipsisIcon,
  LogOutIcon,
  ShieldCheckIcon,
  ShieldOffIcon,
  Trash2Icon,
  UnlockIcon,
} from "lucide-react";

import {
  banUserAction,
  deleteUserAction,
  revokeUserSessionsAction,
  setAdminRoleAction,
  unbanUserAction,
  type AdminActionState,
} from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { MAX_BAN_REASON_LENGTH } from "@/lib/validation/admin";
import { cn } from "@/lib/utils";

type UserActionsMenuProps = {
  user: {
    id: string;
    name: string;
    email: string;
    isAdmin: boolean;
    banned: boolean;
  };
};

type ActionKind =
  "revoke" | "ban" | "unban" | "makeAdmin" | "removeAdmin" | "delete";

type Action = (
  previousState: AdminActionState,
  formData: FormData,
) => Promise<AdminActionState>;

const IDLE: AdminActionState = { status: "idle", message: "" };
const NETWORK_ERROR =
  "Kunde inte nå servern. Kontrollera din internetanslutning.";

function dialogFor(
  kind: ActionKind,
  { name, email }: UserActionsMenuProps["user"],
) {
  const dialogs: Record<
    ActionKind,
    {
      title: string;
      description: string;
      confirm: string;
      destructive: boolean;
      action: Action;
      fields?: Record<string, string>;
    }
  > = {
    revoke: {
      title: `Logga ut ${name}?`,
      description:
        "Alla inloggningar avslutas på alla enheter. Användaren kan logga in igen direkt.",
      confirm: "Logga ut överallt",
      destructive: false,
      action: revokeUserSessionsAction,
    },
    ban: {
      title: `Spärra ${name}?`,
      description:
        "Användaren loggas ut från alla enheter och kan inte logga in förrän du häver spärren. Inget raderas.",
      confirm: "Spärra kontot",
      destructive: true,
      action: banUserAction,
    },
    unban: {
      title: `Häv spärren för ${name}?`,
      description: "Användaren kan logga in igen.",
      confirm: "Häv spärren",
      destructive: false,
      action: unbanUserAction,
    },
    makeAdmin: {
      title: `Gör ${name} till admin?`,
      description:
        "Användaren får se alla användare och kan spärra, radera och ändra roller, också för dig.",
      confirm: "Gör till admin",
      destructive: false,
      action: setAdminRoleAction,
      fields: { makeAdmin: "true" },
    },
    removeAdmin: {
      title: `Ta bort admin för ${name}?`,
      description: "Användaren blir en vanlig användare och ser inte /admin.",
      confirm: "Ta bort admin",
      destructive: true,
      action: setAdminRoleAction,
      fields: { makeAdmin: "false" },
    },
    delete: {
      title: `Radera ${name}?`,
      description: `Kontot och all data raderas permanent: sökprofiler, Om mig, jobbmatchningar, jobbsidor, AI-anrop och Gemini-nyckel. Det går inte att ångra. Skriv ${email} för att bekräfta.`,
      confirm: "Radera kontot permanent",
      destructive: true,
      action: deleteUserAction,
    },
  };
  return dialogs[kind];
}

/** Adminens åtgärder för en användare. Visas aldrig på adminens egen rad. */
export function UserActionsMenu({ user }: UserActionsMenuProps) {
  const [open, setOpen] = useState<ActionKind | null>(null);
  const [result, setResult] = useState<AdminActionState>(IDLE);

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label={`Åtgärder för ${user.name}`}
            >
              <EllipsisIcon aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={() => setOpen("revoke")}>
            <LogOutIcon aria-hidden="true" />
            Logga ut överallt
          </DropdownMenuItem>
          {user.banned ? (
            <DropdownMenuItem onClick={() => setOpen("unban")}>
              <UnlockIcon aria-hidden="true" />
              Häv spärren
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setOpen("ban")}>
              <BanIcon aria-hidden="true" />
              Spärra
            </DropdownMenuItem>
          )}
          {user.isAdmin ? (
            <DropdownMenuItem onClick={() => setOpen("removeAdmin")}>
              <ShieldOffIcon aria-hidden="true" />
              Ta bort admin
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setOpen("makeAdmin")}>
              <ShieldCheckIcon aria-hidden="true" />
              Gör till admin
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpen("delete")}
          >
            <Trash2Icon aria-hidden="true" />
            Radera konto
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {result.status !== "idle" ? (
        <p
          role={result.status === "error" ? "alert" : "status"}
          className={cn(
            "max-w-56 text-right text-xs",
            result.status === "error"
              ? "text-destructive"
              : "text-muted-foreground",
          )}
        >
          {result.message}
        </p>
      ) : null}

      {open ? (
        <ActionDialog
          key={open}
          kind={open}
          user={user}
          onClose={() => setOpen(null)}
          onDone={(state) => {
            setResult(state);
            setOpen(null);
          }}
        />
      ) : null}
    </div>
  );
}

function ActionDialog({
  kind,
  user,
  onClose,
  onDone,
}: {
  kind: ActionKind;
  user: UserActionsMenuProps["user"];
  onClose: () => void;
  onDone: (state: AdminActionState) => void;
}) {
  const dialog = dialogFor(kind, user);
  const [error, setError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [pending, startTransition] = useTransition();
  const emailMatches =
    confirmEmail.trim().toLowerCase() === user.email.toLowerCase();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const state = await dialog
        .action(IDLE, formData)
        .catch((): AdminActionState => ({
          status: "error",
          message: NETWORK_ERROR,
        }));
      if (state.status === "error") {
        setError(state.message);
      } else {
        onDone(state);
      }
    });
  }

  return (
    <Dialog open onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{dialog.title}</DialogTitle>
            <DialogDescription>{dialog.description}</DialogDescription>
          </DialogHeader>

          <input type="hidden" name="userId" value={user.id} />
          {Object.entries(dialog.fields ?? {}).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}

          {kind === "ban" ? (
            <Field>
              <FieldLabel htmlFor={`ban-reason-${user.id}`}>
                Anledning (valfri)
              </FieldLabel>
              <Input
                id={`ban-reason-${user.id}`}
                name="reason"
                maxLength={MAX_BAN_REASON_LENGTH}
                disabled={pending}
              />
              <FieldDescription>
                Visas bara här på adminsidan, inte för användaren.
              </FieldDescription>
            </Field>
          ) : null}

          {kind === "delete" ? (
            <Field>
              <FieldLabel htmlFor={`confirm-email-${user.id}`}>
                Användarens e-postadress
              </FieldLabel>
              <Input
                id={`confirm-email-${user.id}`}
                name="confirmEmail"
                type="email"
                autoComplete="off"
                maxLength={320}
                value={confirmEmail}
                onChange={(event) => setConfirmEmail(event.target.value)}
                disabled={pending}
                required
              />
            </Field>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline">
                  Avbryt
                </Button>
              }
            />
            <Button
              type="submit"
              variant={dialog.destructive ? "destructive" : "default"}
              disabled={pending || (kind === "delete" && !emailMatches)}
            >
              {pending ? <Spinner data-icon="inline-start" /> : null}
              {dialog.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
