<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project conventions

- Use npm; `package-lock.json` is the source of truth.
- Keep Server Components as the default. Add `"use client"` only where browser APIs, state, effects, or event handlers require it.
- Validate all untrusted input at system boundaries with Zod: forms, route handlers, server actions, scraper responses, and AI output.
- Use shadcn/ui components from `src/components/ui` before creating custom controls. Read the project shadcn skill and run `npx shadcn@latest docs <component>` before using or changing a component.
- Keep secrets server-side. Never expose database credentials, auth secrets, or Gemini keys in `NEXT_PUBLIC_*`, client bundles, logs, or error payloads.
- A user's Gemini key is BYOK data: encrypt it at rest, decrypt it only for the server-side request, never return the full key after saving, and support replacement and deletion.
- Run `npm run check` and `npm run build` before considering an issue complete.

## Versioned documentation

Read documentation when implementing the relevant area; do not copy entire `llms.txt` files into the repository.

- Next.js: always prefer the installed documentation under `node_modules/next/dist/docs/`.
- shadcn/ui: `https://ui.shadcn.com/llms.txt` and the installed project skill.
- Prisma: `https://www.prisma.io/llms-full.txt`; check `https://www.prisma.io/changelog.md` before implementation.
- Zod: `https://zod.dev/llms.txt`.
- Better Auth: `https://better-auth.com/llms.txt`; use documentation matching the installed version.
- Gemini: `https://aistudio.google.com/llms.txt`; use the official `@google/genai` SDK.
