<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Template Architecture & UI Standards (Mandatory)

This project is a lightweight, fast, reusable **Next.js App Router** template. All contributors and agents MUST follow these rules:

### 1. UI Components — `shadcn/ui` (Base UI) First
- **Mandatory:** Use **`shadcn/ui` with Base UI** (`@base-ui/react`) components in `src/components/ui/` for all standard and interactive UI primitives (buttons, dialogs, sheets/drawers, dropdowns, navigation menus, inputs, selects, tabs, cards, tooltips, badges, etc.).
- **Do not hand-build UI primitives** with raw HTML + Tailwind CSS unless it is strictly necessary and no `shadcn/ui` (Base UI) component fits the requirement.
- Prefer semantic design tokens (`bg-background`, `text-foreground`, `border-border`, `text-muted-foreground`, etc.) over hardcoded color classes, and keep component variants lean.

### 2. Tailwind CSS (v4) — Moderate, Layout-Focused Use
- Latest **Tailwind CSS v4** is required and powers `shadcn/ui` and page layout.
- Use Tailwind CSS **moderately**: reserve utility classes for layout, spacing, responsive containers (`flex`, `grid`, `gap`, `max-w-*`, padding/margins), and semantic theme styling — not for reinventing interactive UI primitives.

### 3. State Management — Lightweight & App-Router Native
- **Server data:** Use **React Server Components (RSC)** and **Server Actions** by default. Keep `"use client"` strictly in leaf interactive components.
- **URL state:** Store shareable UI state (filters, search, sorting, pagination, active tabs) in URL `searchParams`.
- **Shared client state (Mandatory: `Zustand`):** When shared client-side state is needed (e.g., global UI toggles, drawers, user preferences, multi-step forms), use **Zustand** with small, feature-scoped stores (e.g., `src/stores/`) and `useShallow` for multi-field selectors. Do not use Redux or store server/database records in global client stores.
- **Local UI state:** Use React `useState` for state scoped to a single component.

### 4. Forms, Validation, Notifications & Theming
- **Forms & Validation (Mandatory):** Use **React Hook Form** (`react-hook-form`) with **Zod** (`zod` + `@hookform/resolvers`) for multi-field client forms, and **Zod** (with React 19 `useActionState` where appropriate) for simple forms and all Server Action / API input validation. Do not use Formik or Yup.
- **Notifications:** Use **Sonner** (`sonner` via `src/components/ui/sonner.tsx`) for toast notifications.
- **Theming:** Use **`next-themes`** (`ThemeProvider` in root layout) for light/dark theme management.

### 5. Internationalization (i18n) — `next-intl`
- **Mandatory:** Use **`next-intl`** (`src/i18n/routing.ts`, `src/i18n/request.ts`, `src/proxy.ts`, `messages/{ka,en,ru}.json`) for all user-facing text across `ka`, `en`, and `ru` locales (`defaultLocale: "ka"`, `localePrefix: "as-needed"`).
- Use `Link`, `useRouter`, and `usePathname` from `@/i18n/navigation` for internal navigation instead of `next/link` or `next/navigation`.
- Use `getTranslations` in Server Components and `useTranslations` in Client Components; avoid hardcoded UI copy.

### 6. Performance & Quality Baseline
- Keep dependencies minimal and bundle size lightweight; avoid unnecessary client wrappers or providers beyond `ThemeProvider` and `NextIntlClientProvider`.
- Preserve semantic HTML, keyboard accessibility, and dark/light theme compatibility.

### 7. Engineering Documentation (`dev-docs/`)
- Follow the folder structure, semantics (`blueprints`, `constraints`, `instructions`, `plans`, `reviews`, `audits`), and `YYYY.MM.DD-<slug>.md` naming convention documented in [`dev-docs/README.md`](./dev-docs/README.md).
- Consult `dev-docs/constraints/` and relevant `dev-docs/blueprints/` before planning or implementing major changes.

### 8. Local Git Commits (Memory & Diff Checkpoints — Mandatory)
- Every completed plan/task MUST end with a **local git commit** (do not push unless explicitly requested).
- **Mandatory pre-commit gate:** Always pass lint, TypeScript type check (`pnpm exec tsc --noEmit`), and production build (`pnpm build`) before committing.
- **Format (`cNNN`):**
  ```text
  cNNN <type>(<scope>): <outcome-oriented summary>

  - <Concrete changes, files/modules added, updated, or removed>
  - <Key architectural decisions / why>
  - <Verification results (lint, type check, build, audit)>
  ```
- Determine `cNNN` by incrementing the latest `cNNN` number in `git log` (starting at `c001`). Treat each commit message as durable project memory and a clean diff checkpoint.
