# BucketList

A local-first bucket list app built with React, Vite, TypeScript, and Tailwind CSS. Group the things you want to see and do into illustrated lists, check them off, and watch the progress add up — no account, backend, or database. The interface is available in **English** and **简体中文**. See [design.md](./design.md) for the full design specification.

## Preview

![BucketList overview](./docs/screenshots/overview.png)

![A list and its items](./docs/screenshots/list-detail.png)

## Features

- **English / 简体中文 interface** with a one-click language toggle in the hero — auto-detects Chinese browser locales on first visit, remembers your choice, and includes it in backups
- **Private Azure deployment**: Azure Static Web Apps built-in Microsoft Entra ID sign-in, limited to an invited `owner` role, with branded bilingual login / no-access pages
- **User-defined lists** with a name, optional description, and one of six built-in illustrated covers (for example “豆瓣电影 250”, “Places to visit”, “Books to read”)
- **Items live inside lists**: add, edit, move between lists, complete, and delete them with priority, target date, and notes
- **Optional numeric progress ranges**: give an item a start value, end value and current value (e.g. read page 23 of a 100-page book → 23% progress); optional and fully bilingual
- **Progress is derived from the items themselves**: every list card on the overview shows its item count, completed count and percentage; ranged items contribute partial progress; the hero shows overall progress across all lists
- Search, status filter, and sort inside each list
- Light / dark / system theme with a full-width illustrated hero, glass panels, serif display headings, and soft gradient background blobs
- Data persisted to `localStorage` (no backend required), with a best-effort persistent-storage request and a save-failure warning
- Export/import JSON backups from the header (schema v4; legacy v1/v2/v3 backups are upgraded on import)
- Flushes pending writes when the tab is hidden or closed
- Accessible dialogs, keyboard support, reduced-motion support, and a responsive mobile-first layout

## Lists & progress

Lists replace the old fixed categories. A list is just a named collection with a cover; items reference their list by `listId`.

- **Overview**: hero with overall progress, then a grid of list cards. Each card derives its progress from the items that live inside that list — there are no separately stored counters to drift out of sync. If a list has 5 items and 2 are completed, it shows **2 of 5 done · 40%**; an item at 23% contributes 0.23 to the average.
- **List detail**: open a card to see its own cover banner with the same derived progress, then search, filter, sort, add, complete, edit, move, or delete its items. Use **All lists** to return to the overview.
- Deleting a list also deletes the items inside it (after confirmation); deleting or editing an item updates every progress display automatically.

### Optional numeric progress

In the add/edit item dialog, fill the optional **Start / End / Current** fields (起始值 / 终止值 / 当前值), e.g. a 100-page book: start `0`, end `100`, current `23`. The item card then shows **23 / 100 · 23%** with its own progress bar.

- An item's progress fraction is `clamp((current − start) / (end − start), 0, 1)`; items without a range contribute `1` if completed and `0` otherwise.
- A list's (and the overall) percentage is the rounded average of all its item fractions. Completed counts remain counts of ticked items.
- Completion follows the range: setting current to the end value marks the item completed automatically; lowering it clears completed. Ticking the checkbox jumps current to the end, unticking resets it to the start.
- Clear all three fields to remove the range while keeping the item; `current` defaults to `start` when left empty. Non-zero starts work too (e.g. 50 → 150, current 75 = 25%).

## Languages

- On first visit the language is detected from the browser (`zh`, `zh-CN`, `zh-TW`… → 简体中文, otherwise English).
- The hero’s globe button shows the current language (`EN` / `中文`) and switches instantly. Every label, dialog, validation message, placeholder, date format and screen-reader announcement follows, and `<html lang>` becomes `en` or `zh-CN`.
- The brand name is localized too: **BucketList** in English and **愿望清单** in Chinese, including the browser tab title and the brand labels in the hero and list-detail header.
- The choice is stored in persisted state (`language: "en" | "zh"`), restored on reload, and carried by v4 backups. Importing a v1/v2 backup keeps the current UI language.
- All copy lives in the typed dictionary in [`src/i18n/translations.ts`](./src/i18n/translations.ts); adding a language means adding a dictionary and a `Language` union member.

| 中文总览                                        | 中文列表详情                                           |
| ----------------------------------------------- | ------------------------------------------------------ |
| ![中文总览](./docs/screenshots/overview-zh.png) | ![中文列表详情](./docs/screenshots/list-detail-zh.png) |

## Data safety (no backend, no database)

- All data lives in this browser under the `bucketlist:state` localStorage key (schema version 4). Nothing is uploaded anywhere.
- **Migration from earlier versions**:
  - A stored **v3** state/backup (no progress fields) upgrades in place to v4.
  - A stored **v2** state (no language field) upgrades in place to v4; its language is detected from the browser.
  - State stored under the old `bucketlist:v1` key is read automatically when no newer state exists. Each old category that actually contains items becomes a list of the same name (`Travel`, `Career`, `Adventure`, `Skills`, `Personal`) with a matching cover, and the old key is left untouched as a fallback.
- On load the app quietly asks the browser to mark its storage as persistent (`navigator.storage.persist()`). When granted, a small confirmation appears under the hero and the browser won't evict the list automatically under storage pressure. Chrome decides silently from site engagement (bookmarks, installing as an app, repeat visits) and often declines on a fresh or local origin — that is **not** a save error, so the app simply keeps saving to `localStorage` and shows no warning. Firefox may prompt; private windows and some browsers don't support the API. Exporting a JSON backup remains the reliable safeguard because clearing site data always removes local data.
- The download button exports `{ version: 4, lists, items, theme, language }` as a dated JSON file (items may include `progress: { start, end, current? }`). The upload button imports a backup: v4 files are validated strictly (valid language, valid progress ranges, and any malformed entry, duplicate id, orphan item or unknown cover rejects the whole file), v1/v2/v3 backups are upgraded to v4 (v3 keeps its stored language; v1/v2 keep the current UI language when they have none), and the current data is replaced only after you confirm.
- If saving fails (quota exceeded, storage blocked, private mode), a warning tells you to export a backup before closing the tab.
- Persistent storage is not a backup: clearing site data, using another browser/device, or uninstalling the browser still removes it. Export a JSON backup regularly and keep it somewhere safe.

## Private access on Azure Static Web Apps

The repo includes everything needed for edge authentication on Azure Static Web Apps: [`public/staticwebapp.config.json`](./public/staticwebapp.config.json) plus standalone bilingual pages under [`public/auth/`](./public/auth/). No login code, tokens or secrets live in the React app.

![Private sign-in page](./docs/screenshots/login.png)

- Every app route requires the custom role `owner`. Anonymous visitors are redirected to `/auth/login.html`; signed-in accounts without `owner` see `/auth/unauthorized.html` (with their account email and a sign-out / switch-account link).
- Only Microsoft Entra ID sign-in is enabled (`/.auth/login/aad`); GitHub, Google, Facebook, X and Twitter login routes return `404`.
- When hosted on SWA, the hero also shows the signed-in account and a sign-out button (`useStaticWebAuthUser` reads `/.auth/me` only in production builds). Local `npm run dev` stays login-free and makes no auth request.
- **You sign in with your Microsoft account** (the one you invite). The app never sees your password; Azure Static Web Apps manages the session cookie. SWA's preconfigured provider accepts any Microsoft account to authenticate, but only the invited `owner` role can open the app — everyone else gets the unauthorized page. To restrict at the tenant level too, use SWA Standard with a custom Entra ID registration.

### One-time Azure setup

1. Create an **Azure Static Web App** (Free plan works) connected to this GitHub repo: app location `/`, output location `dist`, no API. Azure adds the GitHub Actions workflow automatically.
2. Open the site URL once: you will land on the login page. Sign in with Microsoft — before being invited, you will see the no-access page.
3. In the Static Web App resource: **Settings → Role Management → Invite**. Choose authorization provider **Microsoft Entra ID**, enter your Microsoft account email, pick the site domain, set role to `owner`, set expiry (max 168 hours), generate the invite link and open it while signed in with that same Microsoft account. Your account is now an `owner`.
4. Verify: sign out → login page; sign in with another Microsoft account → no-access page; the app opens only for your invited account.

Local development (`npm run dev`) ignores SWA route rules (no login needed). Auth gates access to the deployed app only: data still lives in each browser origin's `localStorage`, so export a JSON backup from `localhost` and import it on the Azure origin if you want to move your local data. See [design.md §12](./design.md) for details.

## Getting started

```powershell
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Scripts

| Script               | Description                                         |
| -------------------- | --------------------------------------------------- |
| `npm run dev`        | Start the Vite dev server                           |
| `npm run build`      | Typecheck (`tsc --noEmit`) and build for production |
| `npm run preview`    | Preview the production build                        |
| `npm test`           | Run the Vitest suite once                           |
| `npm run test:watch` | Run tests in watch mode                             |
| `npm run lint`       | Lint with ESLint                                    |
| `npm run format`     | Format with Prettier                                |

## Project structure

```
src/
  assets/        hero.svg and covers/*.svg (bundled, offline-friendly artwork)
  components/    Header, ListsOverview, ListCard, ListDialog, Toolbar, ItemList, ItemCard, LanguageToggle, dialogs, etc.
  constants/     covers.ts (cover options), priorities.ts (priority labels / badges / rank)
  hooks/         useBucketList, useTheme, usePersistentStorage
                 + useStaticWebAuth (reads /.auth/me only in production builds)
  i18n/          translations.ts (typed en/zh dictionaries), useI18n.ts, detectLanguage.ts
  store/         reducer (lists + items + language + progress sync), selectors (weighted derived stats), storage (v4 + v3/v2/v1 migration), persistence, context/provider
  test/          Test setup
  utils/         ID and locale-aware date helpers, progress.ts (range validation + fractions)
  App.tsx        Overview / list detail composition, dialogs and announcements
  main.tsx       Entry point
public/
  staticwebapp.config.json  Azure SWA route rules, owner-only access, 401/403 handling
  auth/                     standalone bilingual login.html / unauthorized.html + auth.css
```

Build output goes to `dist/`. Design previews live in `docs/screenshots/`.
