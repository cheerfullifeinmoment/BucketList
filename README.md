# BucketList

A private, local-first bucket list app built with React, Vite, TypeScript, and Tailwind CSS. Group the things you want to see and do into illustrated lists, check them off, and watch the progress add up. Data is saved in the browser first and can sync automatically to your own private Azure Blob Storage through an Azure Functions API. Local use needs no account, backend, or database. The interface is available in **English** and **简体中文**. See [design.md](./design.md) for the full design specification.

## Preview

![BucketList overview](./docs/screenshots/overview.png)

![A list and its items](./docs/screenshots/list-detail.png)

## Features

- **English / 简体中文 interface** with a one-click language toggle in the hero — auto-detects Chinese browser locales on first visit, remembers your choice, and includes it in backups
- **Private Azure deployment**: Azure Static Web Apps built-in Microsoft Entra ID sign-in, limited to an invited `owner` role, with branded bilingual login / no-access pages
- **Automatic cloud sync (optional)**: when the Azure Functions API is deployed and configured, the signed-in owner's whole v4 document is stored in private Azure Blob Storage with ETag conflict checks — no manual import/export needed
- **User-defined lists** with a name, optional description, and one of twelve built-in illustrated covers (for example “豆瓣电影 250”, “Places to visit”, “Books to read”)
- **Items live inside lists**: add, edit, move between lists, complete, and delete them with priority, target date, notes, and an optional external URL that renders as a safe clickable link
- **Optional numeric progress ranges**: give an item a start value, end value and current value (e.g. read page 23 of a 100-page book → 23% progress); optional and fully bilingual
- **Progress is derived from the items themselves**: every list card on the overview shows its item count, completed count and percentage; ranged items contribute partial progress; the masthead shows overall progress across all lists
- Search, status filter, and sort inside each list
- **Four paper-and-ink palettes** (terracotta, indigo, plum and pine), each with light and dark variants plus a system appearance mode, remembered in your data and applied to the signed-in app and auth pages
- **Browser-first persistence**: every change saves to `localStorage` immediately (works offline and without a backend), with a best-effort persistent-storage request and a save-failure warning; cloud sync runs alongside it
- **Installable home-screen icon**: dedicated paper-journal icon, web app manifest and Apple touch icon so adding the site to an iPhone Home Screen no longer falls back to a generated letter tile
- Export/import JSON backups from the header remain available as a manual backup and for moving data between accounts (schema v4; legacy v1/v2/v3 backups are upgraded on import)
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

## Data safety (browser-first)

- All data is saved in this browser under the `bucketlist:state` localStorage key (schema version 4). Plain `npm run dev` and hosts without the API keep it strictly local. When the Azure Functions API is deployed and configured, the signed-in `owner`'s document is also stored in their private Blob container (see [Cloud sync](#cloud-sync-optional)).
- **Migration from earlier versions**:
  - A stored **v3** state/backup (no progress fields) upgrades in place to v4.
  - A stored **v2** state (no language field) upgrades in place to v4; its language is detected from the browser.
  - State stored under the old `bucketlist:v1` key is read automatically when no newer state exists. Each old category that actually contains items becomes a list of the same name (`Travel`, `Career`, `Adventure`, `Skills`, `Personal`) with a matching cover, and the old key is left untouched as a fallback.
- On load the app quietly asks the browser to mark its storage as persistent (`navigator.storage.persist()`). When granted, a small shield appears in the top toolbar and the browser won't evict the list automatically under storage pressure. Chrome decides silently from site engagement (bookmarks, installing as an app, repeat visits) and often declines on a fresh or local origin — that is **not** a save error, so the app simply keeps saving to `localStorage` and shows no warning. Firefox may prompt; private windows and some browsers don't support the API. Exporting a JSON backup remains the reliable safeguard because clearing site data always removes local data.
- The download button exports `{ version: 4, lists, items, theme, palette, language }` as a dated JSON file (items may include `progress: { start, end, current? }`). The upload button imports a backup: v4 files are validated strictly (valid language, valid progress ranges, and any malformed entry, duplicate id, orphan item or unknown cover rejects the whole file), v1/v2/v3 backups are upgraded to v4 (v3 keeps its stored language; v1/v2 keep the current UI language when they have none), and the current data is replaced only after you confirm.
- If saving fails (quota exceeded, storage blocked, private mode), a warning tells you to export a backup before closing the tab.
- Persistent storage is not a backup: clearing site data, using another browser/device, or uninstalling the browser still removes it. Export a JSON backup regularly and keep it somewhere safe.
- Cloud sync keeps automatic version backups before overwriting a changed cloud document (see [Cloud sync](#cloud-sync-optional)). They are not pruned automatically and there is no restore button; download a backup and import it with **Import backup** to restore. Periodic JSON exports remain a simple portable safeguard.

## Cloud sync (optional)

Cloud sync stores **one JSON document per owner** — the same `{ version: 4, lists, items, theme, palette, language }` shape used by `localStorage` and backups — in private Azure Blob Storage. It is designed for one person using several browsers or devices.

### How it works

- The frontend calls two endpoints on the Azure Static Web Apps Functions API:
  - `GET /api/state` → `{ state, etag, updatedAt }` (`state` and `etag` are `null` before the first write)
  - `PUT /api/state` with `{ state, etag }`; a stale `etag` returns `409` with the current cloud copy
- Every request is authenticated by SWA; the function reads `x-ms-client-principal`, requires the `owner` role, and stores the document at `<prefix>/users/<sha256(userId)>/state.json`. The container stays private; the connection string exists only in server-side app settings.
- **Automatic version backup**: before overwriting an existing cloud document whose content actually changes, the API first copies the old document to `<prefix>/backups/users/<sha256(userId)>/state-<UTC timestamp>-<8 hex chars>.json` in the same private container (for example `prod/backups/users/<hash>/state-2026-12-30T14-22-31-123Z-ab12cd34.json`). A brand-new document and a no-op write (identical canonical JSON) create no backup. A stale ETag still returns `409` before any backup or write. If the backup upload fails, `state.json` is not overwritten; if the main upload fails after the backup succeeds, an extra valid backup can remain. Backups are complete v4 JSON files with `application/json` content type. There is no automatic retention or cleanup yet, so old backups accumulate until you delete them (or add a Blob Storage lifecycle rule).
- `localStorage` remains immediate and offline-first; a change is pushed about one second after you stop editing. The cloud document is read when the app starts and on reconnect/visibility changes.
- `bucketlist:sync` in localStorage records the last synced ETag and content hash. If the cloud is empty, your local data is uploaded. A fresh browser with no local data adopts the cloud copy. If both sides have data but there is no sync record, you choose which copy to keep. If the cloud changed while this browser also has unsynced edits, a conflict dialog offers **Use cloud data** or **Overwrite cloud with this browser**.
- A labeled cloud badge shows **checking / saving / synced / local only / offline / conflict / error** in the overview masthead and list-detail top bar. The status switches to "Saving…" as soon as a local edit is detected, so "Synced" always means the current document reached the cloud. The badge is visible even when the API is unavailable; plain `npm run dev` therefore shows **Local only**.
- Export/import JSON remains available as a manual backup and for moving data between unrelated accounts.

![Cloud sync conflict dialog](./docs/screenshots/cloud-conflict.png)

When both this browser and the cloud have changed, choose which copy to keep.

Limitations: this is whole-document sync with last-writer-wins after a conflict choice, not real-time merge. Another device's change is picked up at the next startup, reconnect/visibility check, or conflict. There is no per-item merge, and the API limits one JSON document to 1 MB. Version backups are not pruned automatically and there is no restore button in the UI; to restore, download a backup from the private container and import it with the app's **Import backup** action (preferred, because importing updates the local cache before the restored state syncs back to `state.json`), or replace the blob directly with Azure Storage tools and then reload after clearing that browser's local data.

### Local full-stack development

Prerequisites: [Azure Functions Core Tools](https://learn.microsoft.com/azure/azure-functions/functions-run-local). Azurite and SWA CLI are already listed in `package.json` and install with `npm install`.

```powershell
npm install
npm install --prefix api
Copy-Item api\local.settings.sample.json api\local.settings.json
npm run dev:full
```

- `npm run dev:full` starts Azurite (Blob on `127.0.0.1:10000`), the Functions API on `127.0.0.1:7071`, and Vite on `http://localhost:5173`; Vite proxies `/api` to the local API.
- The local API uses the Azurite container `bucketlist-dev` and prefix `dev`. `BUCKETLIST_DEV_AUTH_BYPASS=true` in the gitignored local settings simulates the `owner` account and is ignored in Azure environments.
- `npm run dev` remains pure-local: no login and no API; the cloud badge shows **Local only**.
- Local data is isolated from production: Azurite/`dev` versus your Azure Storage account/`prod`. Never point `api/local.settings.json` at the production connection string.

### Azure resources and deployment

1. Create a **Storage account** in the same resource group (Standard, LRS, HTTPS only, TLS 1.2+, public blob access disabled). Create a private container such as `bucketlist`; the API can also create it on first write.
2. In the Static Web App → **Settings → Environment variables**, add:
   - `BUCKETLIST_STORAGE_CONNECTION` — the storage connection string (Storage account → **Access keys**)
   - `BUCKETLIST_STORAGE_CONTAINER` — `bucketlist` (optional; this is the default)
   - `BUCKETLIST_STORAGE_PREFIX` — `prod` (optional; this is the default)

   Do not set `BUCKETLIST_DEV_AUTH_BYPASS` in Azure.

3. Make sure the GitHub Actions workflow deploys the API: `app_location: "/"`, `api_location: "api"`, `output_location: "dist"`. This repo's workflow already sets `api_location` to `api`, and `public/staticwebapp.config.json` declares `platform.apiRuntime: "node:22"`.
4. Push to `main`; GitHub Actions builds and deploys the frontend and API. Sign in as the `owner`, make an edit, and confirm the cloud badge shows synced. Open a second browser (or a private window) signed in as the same owner to confirm the data appears.
5. Verify in Azure: without an authenticated `owner` session, `/api/state` returns `401`/`403`; in the Storage account → **Containers** → `bucketlist`, a `prod/users/.../state.json` blob should exist after the first sync.

> The connection string is a secret: paste it only into Azure app settings, never into the repo or chat. For a single owner's small JSON document the expected running cost is very low; a small cost-budget alert in Azure is optional extra safety. See [design.md §13](./design.md) for the full architecture and limits.

## Private access on Azure Static Web Apps

The repo includes everything needed for edge authentication on Azure Static Web Apps: [`public/staticwebapp.config.json`](./public/staticwebapp.config.json) plus standalone bilingual pages under [`public/auth/`](./public/auth/). No login code, tokens or secrets live in the React app.

![Private sign-in page](./docs/screenshots/login.png)

- Every app route requires the custom role `owner`. Anonymous visitors are redirected to `/auth/login.html`; signed-in accounts without `owner` see `/auth/unauthorized.html` (with their account email and a sign-out / switch-account link).
- Only Microsoft Entra ID sign-in is enabled (`/.auth/login/aad`); GitHub, Google, Facebook, X and Twitter login routes return `404`.
- When hosted on SWA, the hero also shows the signed-in account and a sign-out button (`useStaticWebAuthUser` reads `/.auth/me` only in production builds). Local `npm run dev` stays login-free and makes no auth request.
- **You sign in with your Microsoft account** (the one you invite). The app never sees your password; Azure Static Web Apps manages the session cookie. SWA's preconfigured provider accepts any Microsoft account to authenticate, but only the invited `owner` role can open the app — everyone else gets the unauthorized page. To restrict at the tenant level too, use SWA Standard with a custom Entra ID registration.

### One-time Azure setup

1. Create an **Azure Static Web App** (Free plan works) connected to this GitHub repo: app location `/`, API location `api`, output location `dist`. Azure adds/uses the GitHub Actions workflow; this repo's workflow deploys the API from `api/`.
2. Open the site URL once: you will land on the login page. Sign in with Microsoft — before being invited, you will see the no-access page.
3. In the Static Web App resource: **Settings → Role Management → Invite**. Choose authorization provider **Microsoft Entra ID**, enter your Microsoft account email, pick the site domain, set role to `owner`, set expiry (max 168 hours), generate the invite link and open it while signed in with that same Microsoft account. Your account is now an `owner`.
4. Verify: sign out → login page; sign in with another Microsoft account → no-access page; the app opens only for your invited account.

Local development (`npm run dev`) ignores SWA route rules and needs no login. Auth gates access to the deployed app and API. Without cloud sync, data lives only in each browser origin's `localStorage`; with the API deployed and configured, the signed-in owner's data is restored automatically on other browsers/devices. See [design.md §12](./design.md) for access control and [§13](./design.md) for cloud sync.

## Getting started

For local-only development:

```powershell
npm install
npm run dev
```

Open http://localhost:5173 in your browser. This needs no login and no backend.

To run the full local cloud-sync stack (Azurite + Functions API + Vite):

```powershell
npm install
npm install --prefix api
Copy-Item api\local.settings.sample.json api\local.settings.json
npm run dev:full
```

The local settings file is gitignored; the copy only needs to be made once. See [Local full-stack development](#local-full-stack-development) for details.

## Scripts

| Script               | Description                                             |
| -------------------- | ------------------------------------------------------- |
| `npm run dev`        | Start the Vite dev server (pure local, no login/API)    |
| `npm run dev:full`   | Start Azurite + local Functions API + Vite together     |
| `npm run api`        | Start the local Functions API on port 7071              |
| `npm run azurite`    | Start the local Blob Storage emulator                   |
| `npm run build`      | Typecheck (`tsc --noEmit`) and build for production     |
| `npm run preview`    | Preview the production build                            |
| `npm test`           | Run the Vitest suite once (frontend + API helper tests) |
| `npm run test:watch` | Run tests in watch mode                                 |
| `npm run lint`       | Lint with ESLint                                        |
| `npm run format`     | Format with Prettier                                    |

## Project structure

```
api/
  src/functions/state.js   GET/PUT /api/state: auth, validation, ETag conflict handling
  src/lib/                 auth.js, paths.js, store.js, validate.js
  test/helpers.test.mjs    API helper unit tests (Node environment)
  host.json
  package.json
  local.settings.sample.json  copy to gitignored local.settings.json for local dev

src/
  assets/        hero.svg and covers/*.svg (bundled, offline-friendly artwork)
  components/    Header, ListsOverview, ListCard, ListDialog, Toolbar, ItemList, ItemCard, LanguageToggle,
                 CloudSyncStatus, CloudSyncDialog, dialogs, etc.
  constants/     covers.ts (cover options), priorities.ts (priority labels / badges / rank)
  hooks/         useBucketList, useTheme, usePersistentStorage, useCloudSync (bootstrap/push/conflicts)
                 + useStaticWebAuth (reads /.auth/me only in production builds)
  i18n/          translations.ts (typed en/zh dictionaries), useI18n.ts, detectLanguage.ts
  store/         reducer (lists + items + language + progress sync), selectors (weighted derived stats),
                 storage (v4 + v3/v2/v1 migration), cloudSync (sync meta, hash, conflict policy), context/provider
  test/          Test setup
  utils/         ID and locale-aware date helpers, progress.ts (range validation + fractions)
  App.tsx        Overview / list detail composition, dialogs and announcements
  main.tsx       Entry point
public/
  staticwebapp.config.json  Azure SWA route rules, owner-only access, API runtime, 401/403 handling
  auth/                     standalone bilingual login.html / unauthorized.html + auth.css
```

Build output goes to `dist/`. Design previews live in `docs/screenshots/`.
