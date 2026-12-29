# BucketList

A local-first bucket list app built with React, Vite, TypeScript, and Tailwind CSS. Group the things you want to see and do into illustrated lists, check them off, and watch the progress add up — no account, backend, or database. The interface is available in **English** and **简体中文**. See [design.md](./design.md) for the full design specification.

## Preview

![BucketList overview](./docs/screenshots/overview.png)

![A list and its items](./docs/screenshots/list-detail.png)

## Features

- **English / 简体中文 interface** with a one-click language toggle in the hero — auto-detects Chinese browser locales on first visit, remembers your choice, and includes it in backups
- **User-defined lists** with a name, optional description, and one of six built-in illustrated covers (for example “豆瓣电影 250”, “Places to visit”, “Books to read”)
- **Items live inside lists**: add, edit, move between lists, complete, and delete them with priority, target date, and notes
- **Progress is derived from the items themselves**: every list card on the overview shows its item count, completed count and percentage; the hero shows overall progress across all lists
- Search, status filter, and sort inside each list
- Light / dark / system theme with a full-width illustrated hero, glass panels, serif display headings, and soft gradient background blobs
- Data persisted to `localStorage` (no backend required), with a best-effort persistent-storage request and a save-failure warning
- Export/import JSON backups from the header (schema v3; legacy v1/v2 backups are upgraded on import)
- Flushes pending writes when the tab is hidden or closed
- Accessible dialogs, keyboard support, reduced-motion support, and a responsive mobile-first layout

## Lists & progress

Lists replace the old fixed categories. A list is just a named collection with a cover; items reference their list by `listId`.

- **Overview**: hero with overall progress, then a grid of list cards. Each card derives its progress from the items that live inside that list — there are no separately stored counters to drift out of sync. If a list has 5 items and 2 are completed, it shows **2 of 5 done · 40%**.
- **List detail**: open a card to see its own cover banner with the same derived progress, then search, filter, sort, add, complete, edit, move, or delete its items. Use **All lists** to return to the overview.
- Deleting a list also deletes the items inside it (after confirmation); deleting or editing an item updates every progress display automatically.

## Languages

- On first visit the language is detected from the browser (`zh`, `zh-CN`, `zh-TW`… → 简体中文, otherwise English).
- The hero’s globe button shows the current language (`EN` / `中文`) and switches instantly. Every label, dialog, validation message, placeholder, date format and screen-reader announcement follows, and `<html lang>` becomes `en` or `zh-CN`.
- The brand name is localized too: **BucketList** in English and **愿望清单** in Chinese, including the browser tab title and the brand labels in the hero and list-detail header.
- The choice is stored in persisted state (`language: "en" | "zh"`), restored on reload, and carried by v3 backups. Importing a v1/v2 backup keeps the current UI language.
- All copy lives in the typed dictionary in [`src/i18n/translations.ts`](./src/i18n/translations.ts); adding a language means adding a dictionary and a `Language` union member.

| 中文总览                                        | 中文列表详情                                           |
| ----------------------------------------------- | ------------------------------------------------------ |
| ![中文总览](./docs/screenshots/overview-zh.png) | ![中文列表详情](./docs/screenshots/list-detail-zh.png) |

## Data safety (no backend, no database)

- All data lives in this browser under the `bucketlist:state` localStorage key (schema version 3). Nothing is uploaded anywhere.
- **Migration from earlier versions**:
  - A stored **v2** state (no language field) upgrades in place to v3; its language is detected from the browser.
  - State stored under the old `bucketlist:v1` key is read automatically when no newer state exists. Each old category that actually contains items becomes a list of the same name (`Travel`, `Career`, `Adventure`, `Skills`, `Personal`) with a matching cover, and the old key is left untouched as a fallback.
- On load the app quietly asks the browser to mark its storage as persistent (`navigator.storage.persist()`). When granted, a small confirmation appears under the hero and the browser won't evict the list automatically under storage pressure. Chrome decides silently from site engagement (bookmarks, installing as an app, repeat visits) and often declines on a fresh or local origin — that is **not** a save error, so the app simply keeps saving to `localStorage` and shows no warning. Firefox may prompt; private windows and some browsers don't support the API. Exporting a JSON backup remains the reliable safeguard because clearing site data always removes local data.
- The download button exports `{ version: 3, lists, items, theme, language }` as a dated JSON file. The upload button imports a backup: v3 files are validated strictly (including a valid language; any malformed entry, duplicate id, orphan item or unknown cover rejects the whole file), v1/v2 backups are upgraded to v3 (keeping the current UI language when they have none), and the current data is replaced only after you confirm.
- If saving fails (quota exceeded, storage blocked, private mode), a warning tells you to export a backup before closing the tab.
- Persistent storage is not a backup: clearing site data, using another browser/device, or uninstalling the browser still removes it. Export a JSON backup regularly and keep it somewhere safe.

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
  i18n/          translations.ts (typed en/zh dictionaries), useI18n.ts, detectLanguage.ts
  store/         reducer (lists + items + language), selectors (derived stats), storage (v3 + v2/v1 migration), persistence, context/provider
  test/          Test setup
  utils/         ID and locale-aware date helpers
  App.tsx        Overview / list detail composition, dialogs and announcements
  main.tsx       Entry point
```

Build output goes to `dist/`. Design previews live in `docs/screenshots/`.
