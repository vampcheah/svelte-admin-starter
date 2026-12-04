# Svelte Admin Starter

A production-grade **admin dashboard starter template** built with **SvelteKit 2 · Svelte 5 (runes) · Tailwind CSS v4 · shadcn-svelte**.
Frontend only — no backend. Auth and data are mocked so you can clone it and start building features immediately.

> Default login: **`admin@example.com`** / **`password`** — but any email with an 8+ character password works (mock auth).

---

## ✨ Features

- **Complete shadcn-svelte component set** — all 47 UI primitives pre-installed (`src/lib/core/components/ui`).
- **Polished app shell** — collapsible sidebar (built on shadcn `sidebar`), sticky header with breadcrumbs, command palette (⌘K), notifications, theme & language switchers, user menu.
- **Reusable building blocks** — `PageHeader`, `PageContainer`, `StatCard`, `StatusBadge`, a generic `DataTable` (search / sort / pagination / selection), `EmptyState`, `ConfirmDialog`, `SearchInput`, `CommandMenu`, `ThemeToggle`, `LanguageToggle`, `Spinner`.
- **Refined design system** — "Linear/Vercel" aesthetic: Geist typeface, a single indigo accent, OKLCH tokens, soft elevation, themed scrollbars (no layout shift).
- **Mock auth** — login / register / forgot-password flows with a client-side route guard and an accessible loading skeleton while the session restores.
- **Light i18n** — runes-based, English + 简体中文, locale persisted to `localStorage`.
- **Dark mode** — semantic OKLCH design tokens and one shared light/dark/system preference via `mode-watcher`.
- **20+ example pages** — Dashboard, Users (full CRUD with a slide-out drawer + a `/users/[id]` detail page), Tables, Forms, Charts, Calendar, Inbox (resizable mail), a drag-and-drop Kanban board, Sales Orders, Cart, Pricing, Billing, a Components showcase, Profile, Settings — plus status-aware 404 / error pages.
- **Typed & verified** — strict TypeScript, `svelte-check` clean, production build passes.

## 🧱 Tech stack

| Area       | Choice                             |
| ---------- | ---------------------------------- |
| Framework  | SvelteKit 2 · Svelte 5 (runes)     |
| Styling    | Tailwind CSS v4 · `tw-animate-css` |
| Components | shadcn-svelte · bits-ui            |
| Icons      | `@lucide/svelte`                   |
| Theme      | `mode-watcher`                     |
| Toasts     | `svelte-sonner`                    |
| Charts     | `layerchart`                       |
| Validation | `zod`                              |

## 🚀 Quick start

```bash
npm ci
npm run dev        # http://localhost:5173
```

Then sign in with `admin@example.com` / `password`.

Use Node `^20.19.0 || >=22.12.0`; `npm ci` installs the committed lockfile without changing dependency versions.
SSR is enabled globally. Protected app routes render the loading skeleton until the client restores the mock session, then show the shell or redirect to login.

### Scripts

```bash
npm run dev        # start the dev server
npm run build      # production build
npm run preview    # preview the production build
npm run check      # type-check with svelte-check
npm run lint       # prettier --check + eslint
npm test           # regression tests
npm run check:export # validate the downstream export contract
npm run verify     # complete CI validation sequence
npm run format     # prettier --write
```

## 📂 Project structure

```
src/
├── app.css                  # imports the portable core theme
├── app.html
├── routes/
│   ├── +layout.svelte       # root: stylesheet, ModeWatcher, Toaster, session/locale init
│   ├── +page.ts             # redirects / → config.app.homePath
│   ├── +error.svelte        # status-aware 404 / error page (branded, no shell)
│   ├── (auth)/              # login · register · forgot-password (split-screen, no shell)
│   └── (app)/              # behind the mock auth guard, wrapped in <AppShell>
│       ├── +error.svelte    # in-shell error boundary (keeps sidebar + header)
│       ├── dashboard/  users/  users/[id]/  tables/  forms/  charts/
│       ├── calendar/  inbox/  kanban/        # "Apps"
│       ├── orders/  cart/                     # "Commerce"
│       ├── pricing/  billing/                 # "Billing"
│       ├── components/      # UI kitchen-sink showcase
│       ├── profile/  settings/
└── lib/
    ├── core/                # fixed downstream export root
    │   ├── components/
    │   │   ├── ui/         # 47 shadcn-svelte primitives
    │   │   └── shared/     # portable composite components
    │   ├── shell/          # portable tabs, keep-alive UI, route registry
    │   ├── hooks/  stores/  utils/
    │   ├── theme.css       # design tokens (OKLCH) + dark theme
    │   └── utils.ts        # cn() + shadcn type helpers
    ├── components/
    │   └── shared/         # starter-only i18n/navigation/demo integrations
    ├── shell/              # AppShell, AppSidebar, AppHeader, nav config
    ├── auth/               # mock auth store + types
    ├── i18n/               # light i18n (en, zh-CN)
    ├── features/users/     # per-app-instance demo user state and shared presentation
    └── data/
templates/
└── pages/                  # copy-on-create list, form, detail, dashboard, settings scaffolds
```

## 🧭 Where to start

- **Add a nav item:** edit `src/lib/shell/nav.ts`.
- **Add a page:** copy the closest `templates/pages/<shape>/+page.svelte` into `src/routes/(app)/<name>/`; generated pages do not depend on templates.
- **Add a UI component:** `npx shadcn-svelte@latest add <name>`.
- **Configure the backend URL:** set `config.api.baseUrl` in `src/lib/config/index.ts` (empty = mock mode).
- **Wire a real backend:** implement the seams in `src/lib/auth/provider.ts` (auth) and `src/lib/server/db.ts` (data), then add a server-side guard.

## ✂️ Trim the starter safely

Keep the application infrastructure: `src/routes/+*`, `src/routes/(app)/+*`,
`src/lib/core/`, `src/lib/shell/`, `src/lib/config/`, and any auth, i18n, or shared components
still imported by your app. Everything under `src/routes/(app)/<feature>/` is an example or
feature route and may be removed. Sidebar and command-menu entries for deleted routes disappear
automatically.

Before deleting the current home route, set `config.app.homePath` in
`src/lib/config/index.ts` to another existing `(app)` route. You may also remove
`src/routes/(app)/templates/`, `src/routes/(app)/tables/`, and other demos; keep
`templates/pages/` only if you want copy-on-create page scaffolds. After trimming, run
`npm run check && npm run lint && npm test && npm run build`.

## Portable release contract

Stable releases expose only the paths in `svelte-admin-export.json`: `src/lib/core/**` and
`LICENSE`. The core uses relative internal imports and is consumed by this demo directly.
The portable tab engine, tab bar, keep-alive outlet, and route registry live under
`src/lib/core/shell`; application adapters, navigation, auth, i18n, notifications, routes, and
mock data stay outside the export.

Run `npm run check:export` before release. Downstream repositories should copy the manifest
selection from an immutable `vX.Y.Z` tag without overlays or import rewrites.

### Ask before closing a tab

Pages with unsaved edits can keep the tab bar from closing them. Inside a kept-alive page, call
the adapter helper during component initialisation; the guard follows that tab and is removed
with the component:

```svelte
<script lang="ts">
	import { confirm } from '#lib/confirm.svelte.ts';
	import { useTabCloseGuard } from '#lib/shell/tabs.svelte.ts';

	let dirty = $state(false);
	useTabCloseGuard((tab) => !dirty || confirm({ title: `Discard changes in ${tab.title}?` }));
</script>
```

The portable API is `tabs.registerCloseGuard(target, guard)`, where `target` is a tab id (that
tab only) or a pathname (every tab of that route); it returns a function that removes the guard.
The `tabs` instance is a module singleton, so outside `useTabCloseGuard` register in `onMount`
or `$effect` (never during server rendering) and call the remover on destroy. A guard is asked
at most once per action, so a pathname guard is asked with the first matching tab only and
should account for every tab of its route itself.
A guard receives the tab and the action (`'close'` or `'refresh'`) and returns
`boolean | Promise<boolean>`; `false` or a thrown error keeps the tab as it is. Close, Close
others, Close left, Close right and Close all ask the guards of every tab they would close, in
tab order, and close nothing if one refuses. Refresh asks the guards of the tab it refreshes and
does not refresh if one refuses. The
core helper `useTabCloseGuard(tabs, guard)` and `tabsClosedBy(tabs, action, id)` serve custom
shells. Guards cover the tab bar only: `retain`, `discardRoute`, `reset`, direct
`tabs.close*()` calls and closing the browser are not asked.

## 📖 Documentation (中文指引)

Detailed guides live in [`docs/`](./docs):

- [`docs/DEVELOPMENT.md`](./docs/DEVELOPMENT.md) — 开发指引 · project setup, conventions, common tasks, backend integration.
- [`docs/COMPONENTS.md`](./docs/COMPONENTS.md) — 组件指引 · the three-layer component system, props & usage examples.
- [`docs/DESIGN.md`](./docs/DESIGN.md) — 设计指引 · design tokens, color system, dark mode, theming.
- [`docs/RELEASE.md`](./docs/RELEASE.md) — 稳定版本发布、export contract 与 GenesisOne 交接流程。

## 📝 License

MIT — use it freely as the base for your own admin app.
