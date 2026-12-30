# BucketList — Design Document

> Status: **Implemented — Revision 4** (optional numeric progress ranges, v4 schema, private Azure access control, optional cloud sync).
> Scope: A single-owner web app for collecting the things you want to see and do inside user-defined lists, tracking progress, and celebrating completions. Data is browser-first and can sync to private Azure Blob Storage through an Azure Functions API. Local use needs no account, backend, or database.

---

## 1. Overview

**BucketList** helps a single user capture dreams and goals, group them into named lists (e.g. “豆瓣电影 250”, “Places to visit”, “Books to read”), track completion, and celebrate progress. It is a React single-page application with local persistence and optional cloud sync for the same single owner, available in English and Simplified Chinese.

**Core value proposition:** _“Turn big dreams into a living checklist you actually finish.”_

### Goals

- Fast capture: add an item in under 5 seconds.
- Flexible organization: **user-defined lists replace the old fixed categories**.
- Clarity at a glance: overview cards show each list's item count and completion percentage derived from its items (including partial progress from numeric ranges); the hero shows overall progress.
- Motivation: reward completion with satisfying visual feedback.
- Works offline: all artwork is bundled, state persists locally.
- Bilingual interface: English and 简体中文, switchable at any time; the language preference persists with state.
- Private hosting option: an Azure Static Web Apps deployment can require Microsoft sign-in and limit the whole app to an invited custom role (`owner`).
- Cross-device continuity: when the API is configured, the invited owner's document is restored automatically on another browser or device.
- Visually rich but calm: illustrated hero, cover art for lists, soft glass surfaces, warm light palette and deep dark palette.
- Accessible and responsive (mobile-first → desktop grid).

### Non-Goals (v1–v4)

- Multi-user collaboration, social sharing, or general accounts beyond the invited owner.
- Real-time cooperative editing, per-entity merge, or a relational cloud database.
- Native mobile app.
- File/image uploads for goals or custom cover uploads.

---

## 2. Tech Stack

| Concern              | Choice                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| Framework            | **React 18** (function components + hooks)                                                     |
| Build tool           | **Vite**                                                                                       |
| Language             | **TypeScript** (strict mode)                                                                   |
| Styling              | **Tailwind CSS** (utility-first, dark mode via `class`)                                        |
| Icons                | `lucide-react`                                                                                 |
| Artwork              | Hand-authored local SVG files in `src/assets/` (offline-safe)                                  |
| Internationalization | Small typed dictionary in `src/i18n/` (no runtime dependency); `Intl.DateTimeFormat` for dates |
| State management     | `useReducer` + Context                                                                         |
| Persistence          | `localStorage`, schema version 4, v1–v3 migration, JSON backups                                |
| Cloud sync           | SWA Functions API (Node 22) + private Azure Blob Storage; one JSON document per owner, ETags   |
| Local cloud dev      | Azure Functions Core Tools + Azurite + Vite `/api` proxy (`npm run dev:full`)                  |
| Testing              | Vitest + React Testing Library; Node-environment API helper tests                              |
| Linting/formatting   | ESLint + Prettier                                                                              |

---

## 3. Data Model (v4)

```ts
// src/types.ts

export type Priority = "low" | "medium" | "high";
export type Theme = "light" | "dark" | "system";
export type Language = "en" | "zh";
export type CoverId =
  | "aurora"
  | "sunrise"
  | "lagoon"
  | "forest"
  | "blossom"
  | "cosmos"
  | "desert"
  | "alpine"
  | "city"
  | "meadow"
  | "lighthouse"
  | "library";

export interface GoalList {
  id: string; // crypto.randomUUID()
  title: string; // required, 1–60 chars
  description?: string; // optional, 0–160 chars
  cover: CoverId; // built-in illustrated cover
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
}

export interface ItemProgress {
  start: number; // inclusive start value, e.g. 0
  end: number; // exclusive target value, must be > start, e.g. 100
  current?: number; // latest value, e.g. 23; defaults to start when omitted
}

export interface BucketItem {
  id: string;
  listId: string; // owning list (replaces the old `category` field)
  title: string; // required, 1–80 chars
  description?: string; // optional notes, 0–280 chars
  priority: Priority;
  completed: boolean;
  completedAt?: string; // ISO timestamp, set when completed
  targetDate?: string; // ISO date, optional "when by?"
  progress?: ItemProgress; // optional numeric range progress
  createdAt: string;
  updatedAt: string;
}

export interface ItemDraft {
  listId: string;
  title: string;
  description?: string;
  priority: Priority;
  targetDate?: string;
  progress?: ItemProgress;
}
export interface ItemPatch {
  listId?: string;
  title?: string;
  description?: string;
  priority?: Priority;
  targetDate?: string;
  progress?: ItemProgress | null; // null clears the range
}
export interface ListDraft {
  title: string;
  description?: string;
  cover: CoverId;
}
export interface ListPatch {
  title?: string;
  description?: string;
  cover?: CoverId;
}

export type StatusFilter = "all" | "active" | "completed";
export type SortKey = "newest" | "oldest" | "targetDate" | "priority" | "title";

export interface FilterState {
  search: string;
  status: StatusFilter;
  sort: SortKey;
}

export interface PersistedState {
  version: 4;
  lists: GoalList[];
  items: BucketItem[];
  theme: Theme;
  language: Language; // "en" | "zh"
}
```

### Optional numeric progress (`ItemProgress`)

- An item may carry an optional `progress: { start, end, current? }` range, e.g. reading a 100-page book: `{ start: 0, end: 100, current: 23 }`. Both `start` and `end` are required for a range, `end > start`, and `current` (when present) must lie within `[start, end]`; when omitted, `current` defaults to `start`.
- **Item progress fraction** = `completed ? 1 : clamp((current − start) / (end − start), 0, 1)`. The book above is 23% complete. Items without a range contribute `1` when completed and `0` otherwise.
- **Completion is derived from the range**: creating or editing an item to `current ≥ end` sets `completed = true` and stamps `completedAt`; editing `current` below `end` clears both. Ticking the checkbox on a ranged item sets `current = end`; unticking resets `current = start`.
- **List and overall percent** = `round(100 × average(item progress fractions))`. `completed` / `active` counts remain counts of boolean-completed items. Example: one completed item plus one item at 23% → 62% progress with `1 completed` of `2 items`.

### Built-in covers

| id           | Label (EN / 中文) | Scene                             |
| ------------ | ----------------- | --------------------------------- |
| `aurora`     | Aurora / 极光     | Northern lights over snowy peaks  |
| `sunrise`    | Sunrise / 日出    | Warm sun over layered hills       |
| `lagoon`     | Lagoon / 泻湖     | Turquoise sea with a sailboat     |
| `forest`     | Forest / 森林     | Misty pine forest with light rays |
| `blossom`    | Blossom / 花语    | Pink dawn and cherry branches     |
| `cosmos`     | Cosmos / 星空     | Nebula, ringed planet and stars   |
| `desert`     | Desert / 沙漠     | Sunset dunes and palms            |
| `alpine`     | Alpine / 雪岭     | Moonlit snowy peaks and lake      |
| `city`       | City / 城市       | Waterfront skyline at dusk        |
| `meadow`     | Meadow / 田野     | Meadow path, cottage and tree     |
| `lighthouse` | Beacon / 灯塔     | Lighthouse beam over the sea      |
| `library`    | Library / 书阁    | Reading desk between bookshelves  |

`DEFAULT_COVER_ID = "aurora"`. The hero uses its own `src/assets/hero.svg` (hot-air balloons at dusk).

> Filter/sort/search state is **ephemeral UI state**, reset when switching lists and on import, so a list always opens showing everything.

### Migration & compatibility

- **v1 → v2**: v1 items carried a fixed `category`. On load, each category that actually has items becomes a list with the same title and a mapped cover (`travel → lagoon`, `career → cosmos`, `adventure → forest`, `skills → sunrise`, `personal → blossom`). Items get `listId: "legacy-<category>"` and lose `category`. Categories with no items produce no lists.
- **v2 → v3**: v3 adds `language: "en" | "zh"` to the persisted state. A stored v2 state (no language field) is validated as before and upgraded to v3; its language defaults to the browser language (`navigator.languages[0]` starting with `zh` → `zh`, otherwise `en`).
- **v3 → v4**: v4 adds the optional `progress` range to items. Existing v3 state and v3 backups have no progress fields and remain valid; they upgrade in place to v4. The schema bump ensures older apps reject newer backups instead of silently dropping progress data when re-saving.
- **Storage key**: v4 state is saved under `bucketlist:state` (the same key v2/v3 used, so existing data upgrades in place). If that key is missing, the app reads the legacy `bucketlist:v1` key, migrates it in memory, and leaves the old key untouched while the next save writes v4.
- **Backups**: exported backups are `{ version: 4, lists, items, theme, language }`. Import accepts v4 strictly: a valid language, valid item progress ranges (`start`/`end` finite numbers with `end > start`, optional `current` inside the range), and no malformed list/item, unknown cover, duplicate id or orphan item. Valid v3/v2/v1 backups are upgraded to v4; v3 keeps its stored language, while v2/v1 (which have no language) keep the **current UI language** as fallback.
- **Lenient local load**: malformed entries in stored v4/v3/v2 state are dropped individually instead of wiping everything; an invalid `progress` range is discarded while its item is kept. Unknown covers fall back to `aurora`, unknown themes to `system`, unknown/missing languages to the browser-detected language.

---

## 4. Architecture

```mermaid
flowchart TD
    App[App: overview / list detail] --> Header
    App --> DetailSync[CloudSyncStatus in list detail]
    App --> StorageStatus
    App --> ListsOverview
    App --> Toolbar
    App --> ItemList
    App --> Dialogs[ListDialog / AddItemDialog / ConfirmDialog]
    App --> CloudDialog[CloudSyncDialog]
    Header --> Hero[hero.svg]
    Header --> DataActions
    Header --> LanguageToggle
    Header --> ThemeToggle
    Header --> AuthMenu
    Header --> CloudStatus[CloudSyncStatus]
    Header --> ProgressSummary
    ProgressSummary --> ProgressRing
    ListsOverview --> ListCard
    ListCard --> Covers[covers/*.svg]
    ItemList --> ItemCard
    App --> Provider[BucketListProvider]
    Provider --> Reducer[useReducer store]
    Reducer --> Storage[(localStorage)]
    Provider --> CloudSync[useCloudSync]
    CloudSync -->|GET / PUT /api/state| Api[SWA Functions API]
    Api --> Blob[(Azure Blob Storage · private JSON)]
    App --> I18n[useI18n · typed en/zh dictionaries]
```

### Folder structure

```
BucketList/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig.json
├─ tailwind.config.ts
├─ design.md
├─ README.md
├─ api/
│  ├─ host.json
│  ├─ package.json
│  ├─ local.settings.sample.json
│  ├─ src/
│  │  ├─ functions/state.js      # GET/PUT /api/state (auth, validation, ETag conflicts)
│  │  └─ lib/                    # auth.js, paths.js, store.js, validate.js
│  └─ test/helpers.test.mjs      # Node-environment helper tests
├─ public/
│  ├─ staticwebapp.config.json   # Azure SWA route rules, roles, 401/403 overrides
│  └─ auth/                      # standalone bilingual login / unauthorized pages + CSS
└─ src/
   ├─ main.tsx
   ├─ App.tsx                  # overview ↔ list detail, dialogs, announcements
   ├─ types.ts                 # GoalList, BucketItem, ItemProgress, drafts, PersistedState v4, Language
   ├─ i18n/
   │  ├─ translations.ts       # typed en/zh dictionaries, translate()
   │  ├─ useI18n.ts            # language, t(), formatCount(), setLanguage
   │  └─ detectLanguage.ts     # browser-language default
   ├─ assets/
   │  ├─ hero.svg              # hero illustration
   │  └─ covers/               # aurora, sunrise, lagoon, forest, blossom, cosmos
   ├─ constants/
   │  ├─ covers.ts             # COVERS, isCoverId, getCover
   │  └─ priorities.ts         # priority label keys, badges, rank
   ├─ store/
   │  ├─ BucketListContext.tsx # provider, debounced save, pagehide flush, storageError, cloudSync
   │  ├─ context.ts
   │  ├─ reducer.ts            # item + list + language actions, progress/completion sync
   │  ├─ selectors.ts          # visible items, weighted stats, per-list summaries
   │  ├─ storage.ts            # v4 validation, v3/v2/v1 migration, load/save/backup
   │  ├─ cloudSync.ts          # sync meta, canonical hash, pure first-sync/conflict policy
   │  └─ persistence.ts        # navigator.storage.persist()/persisted() wrapper
   ├─ hooks/
   │  ├─ useBucketList.ts
   │  ├─ useTheme.ts
   │  ├─ useCloudSync.ts       # bootstrap, debounced ETag push, conflict resolution
   │  ├─ useStaticWebAuth.ts     # reads /.auth/me only in production builds
   │  └─ usePersistentStorage.ts
   ├─ components/
   │  ├─ Header.tsx            # hero illustration, brand, controls, overall progress
   │  ├─ ProgressSummary.tsx
   │  ├─ ProgressRing.tsx      # brand / inverse tone
   │  ├─ ListsOverview.tsx     # “Your lists” section, grid, first-list empty state
   │  ├─ ListCard.tsx          # cover, title, item count, derived progress, edit/delete
   │  ├─ ListDialog.tsx        # create/edit list + cover picker
   │  ├─ Toolbar.tsx           # search + status + sort + Add item
   │  ├─ SearchInput.tsx
   │  ├─ StatusSortControls.tsx
   │  ├─ AddItemDialog.tsx     # create/edit/move item; list select; optional progress range
   │  ├─ ItemList.tsx
   │  ├─ ItemCard.tsx          # item details + optional proportional progress bar
   │  ├─ EmptyState.tsx        # empty list / no search matches
   │  ├─ ConfirmDialog.tsx
   │  ├─ DataActions.tsx       # JSON export / import
   │  ├─ StorageStatus.tsx     # persistent storage + save-failure status
   │  ├─ LanguageToggle.tsx    # English ↔ 中文 switch in the hero
   │  ├─ AuthMenu.tsx          # signed-in account + sign-out on Static Web Apps
   │  ├─ CloudSyncStatus.tsx   # synced / syncing / offline / conflict / error badge
   │  ├─ CloudSyncDialog.tsx   # first-sync and update conflict choice
   │  └─ ThemeToggle.tsx
   ├─ utils/
   │  ├─ dates.ts              # locale-aware date formatting
   │  ├─ progress.ts           # range validation, item fraction/percent helpers
   │  └─ ids.ts
   └─ styles/index.css
```

---

## 5. State Management

Single reducer owns all domain state. Components dispatch actions; selectors derive views.

### Actions

| Action            | Payload          | Effect                                                                                                                                                         |
| ----------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ADD_LIST`        | `ListDraft`      | Creates a list (trimmed title/description, cover, timestamps), prepends to `lists`                                                                             |
| `UPDATE_LIST`     | `{ id, patch }`  | Edits title/description/cover, refreshes `updatedAt`                                                                                                           |
| `DELETE_LIST`     | `{ id }`         | Removes the list **and all items whose `listId` matches**                                                                                                      |
| `ADD_ITEM`        | `ItemDraft`      | Creates an item in an existing list (optional progress range; auto-completes when current ≥ end), prepends to `items`; ignored if the list is missing          |
| `UPDATE_ITEM`     | `{ id, patch }`  | Edits fields (including moving to another existing list via `listId`), progress range (null clears) and syncs completion from the range, refreshes `updatedAt` |
| `DELETE_ITEM`     | `{ id }`         | Removes the item                                                                                                                                               |
| `TOGGLE_COMPLETE` | `{ id }`         | Flips `completed`, sets/clears `completedAt`; for ranged items sets `current` to `end` (complete) or `start` (active)                                          |
| `IMPORT_STATE`    | `PersistedState` | Replaces all lists, items, theme and language (used by import after confirmation and by cloud adoption / conflict resolution)                                  |
| `RESET`           | —                | Clears all lists and items, keeps theme and language                                                                                                           |
| `SET_THEME`       | `{ theme }`      | Updates theme preference                                                                                                                                       |
| `SET_LANGUAGE`    | `{ language }`   | Updates the UI language preference (`"en"` / `"zh"`); persisted like theme                                                                                     |

### Derived selectors (`selectors.ts`)

- `selectVisibleItems(items, filters)` — applies search → status → sort (no category filter).
- `selectStats(items)` — `{ total, completed, active, percent }` for any set of items; `percent` is the rounded average of each item's progress fraction (so ranged items contribute partial progress).
- `selectListsWithStats(lists, items)` — `ListSummary[]` (`{ list, stats }`): groups items by `listId` and computes each list's stats from the items that live inside it. Used by the overview; items pointing at missing lists are ignored.

### Persistence & data safety

- On mount: `loadState()` reads `bucketlist:state`; if missing, reads legacy `bucketlist:v1`; parses/migrates (v3/v2/v1 → v4) and falls back to the empty state on failures. A fresh state's language is detected from the browser (`zh` → 中文, otherwise English).
- On state change: debounced `saveState()` (150 ms). Returns success/failure; the provider tracks `storageError` and shows a warning telling the user to export a backup when saving fails.
- On `pagehide` / tab hidden: pending debounced write is flushed immediately.
- Cloud sync, when the API is available, runs beside these local writes: `useCloudSync` reads `/api/state` on startup, pushes debounced snapshots with ETag checks, and may dispatch `IMPORT_STATE` after adopting cloud data or resolving a conflict. See §13.
- Persistent storage: `usePersistentStorage` checks `navigator.storage.persisted()` and, if not already persistent, calls `navigator.storage.persist()`. The request is best-effort: Chrome decides silently from site engagement and often declines on a fresh or local origin; denial and lack of support are normal outcomes and stay silent in the UI. `StorageStatus` shows only a small confirmation when storage is persisted, and a prominent warning when `localStorage` writes actually fail (`storageError`).
- Language preference is state: switching re-renders all UI copy immediately, updates `<html lang>`, and is saved with the rest of the state (and included in backups). Loading a v4/v3 backup adopts the backup's language; loading a v1/v2 backup keeps the current UI language.
- Only `{ version, lists, items, theme, language }` is persisted; filters stay ephemeral.
- Cloud sync bookkeeping lives under a separate `bucketlist:sync` localStorage key (last ETag + content hash) and is not part of the document or backups.

---

## 6. Component Breakdown

| Component            | Responsibility                                                                                                                        | Key props / state                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `App`                | View switching between overview and list detail; dialogs (including cloud conflict); announcements                                    | —                                                                  |
| `Header`             | Hero artwork, brand, export/import, language & theme controls, cloud sync status, overall progress                                    | `onAnnounce`, `onImported`                                         |
| `ProgressSummary`    | Glass card: overall ring, percent, completed/total, list count                                                                        | — (reads context)                                                  |
| `ProgressRing`       | SVG circular progress, `brand` or `inverse` tone                                                                                      | `percent`, `size`, `strokeWidth`, `tone`                           |
| `ListsOverview`      | “Your lists” heading, summary counts, New list CTA, card grid or empty state                                                          | `lists`, `items`, callbacks                                        |
| `ListCard`           | Cover image, title/description, item-count chip, derived progress bar, edit/delete                                                    | `list`, `stats`, callbacks                                         |
| `ListDialog`         | Create/edit a list: name, description, cover radio grid                                                                               | `open`, `mode`, `initialValue`, `onSubmit`, `onClose`              |
| `Toolbar`            | Search, status segmented control, sort select, “Add item”                                                                             | `filters`, `onFiltersChange`, `onAdd`                              |
| `SearchInput`        | Search box with clear button                                                                                                          | `value`, `onChange`                                                |
| `StatusSortControls` | All/Active/Completed toggle + sort dropdown                                                                                           | `status`, `sort`, handlers                                         |
| `AddItemDialog`      | Create/edit/move an item: title, description, list select, target date, priority, optional start/end/current progress range           | `open`, `mode`, `initialValue`, `lists`, `defaultListId`, handlers |
| `ItemList`           | Grid of item cards, or empty state                                                                                                    | `items`, `hasAnyItems`, callbacks                                  |
| `ItemCard`           | Title, notes, optional numeric progress bar (`current / end · percent`), priority/Completed badge, target date, checkbox, edit/delete | `item`, callbacks                                                  |
| `EmptyState`         | Empty list vs no filter matches                                                                                                       | `variant`, `onAdd`, `onClearFilters`                               |
| `ConfirmDialog`      | Guards destructive delete (item or list)                                                                                              | `open`, `title`, `message`, `onConfirm`, `onCancel`                |
| `DataActions`        | Export JSON backup / import with strict validation and confirmation                                                                   | `onAnnounce`, `onImported`                                         |
| `StorageStatus`      | Small confirmation when storage is persisted; save-failure alert (declined/unsupported requests stay silent)                          | — (reads context)                                                  |
| `ThemeToggle`        | Cycles light → dark → system                                                                                                          | —                                                                  |
| `LanguageToggle`     | Switches English ↔ 中文, shows the current language (`EN` / `中文`)                                                                   | — (reads context)                                                  |
| `AuthMenu`           | In production builds, reads `/.auth/me` and shows the signed-in account + sign-out link; hidden locally                               | — (reads context)                                                  |
| `CloudSyncStatus`    | Labeled cloud badge: checking / saving / synced / local only / offline / conflict / error; used in the masthead and list detail       | `showTextOnMobile` (optional)                                      |
| `CloudSyncDialog`    | Alert dialog for first-sync and update conflicts: cloud vs local counts, use cloud / overwrite cloud                                  | — (reads context)                                                  |

**Card interactions:** complete checkbox (optimistic instant + confetti unless reduced motion), hover/focus reveals edit/delete on items; list cards are opened by clicking anywhere on the card, with edit/delete icon buttons overlaid on the cover.

---

## 7. UI / UX Design

### 7.1 Visual direction

- **Mood:** warm, optimistic, “journey/adventure” without being childish — an illustrated dusk scene with floating hot-air balloons.
- **Artwork:** bundled local SVGs — one hero (`hero.svg`) and six list covers; list covers also appear in the cover picker of `ListDialog`.
- **Background:** warm paper `#f5f2ec` in light mode, deep navy `#070b17` in dark mode, with three fixed soft gradient blobs (indigo, amber/fuchsia, sky) blurred behind the content.
- **Surfaces:** `rounded-3xl`/`rounded-[2rem]` cards with `bg-white/70–85` + `backdrop-blur`, subtle borders and layered soft shadows; dark mode uses `white/5–10` glass and `slate-900/70`.
- **Primary action gradient:** indigo-600 → violet-600 (progress bars add fuchsia), white text, rounded-full buttons.
- **Typography:** serif display (`font-serif`) for hero headline, section titles, list titles and dialog titles; Inter/Segoe/system sans for UI text, falling back to system CJK fonts for Chinese. Hero italic accent in amber. Dates use `Intl.DateTimeFormat` (`en-US` / `zh-CN`).
- **Motion:** gentle card entrance (`card-in`), card lift on hover, cover image slow zoom on hover, progress width/ring transitions; all disabled under `prefers-reduced-motion`.

### 7.2 Layout

**Overview (desktop ≥1024px)**

```
┌─────────────────────────────────────────────────────────────┐
│  [hero illustration: dusk sky, balloons, mountains, lake]   │
│  ◈ BUCKETLIST                    [⬇] [⬆] [EN] [theme]     │
│  Turn big dreams into a plan.    ┌───────────────────────┐  │
│  Gather the things …             │ ◯ 33% OVERALL PROGRESS│  │
│                                  │ 3 of 9 items done     │  │
│                                  └───────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
  COLLECTIONS                                   [ + New list ]
  Your lists
  3 lists · 9 items · 3 completed
  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
  │ cover image  │ │ cover image  │ │ cover image  │
  │ 5 items      │ │ 2 items      │ │ 2 items      │
  │ Title        │ │ Title        │ │ Title        │
  │ 2 of 5 done  │ │ 0 of 2 done  │ │ 1 of 2 done  │
  │ ▓▓▓▓░░░ 40%  │ │ ░░░░░░░ 0%   │ │ ▓▓▓▓░░░ 50%  │
  └──────────────┘ └──────────────┘ └──────────────┘
  ┌ ─ ─ ─ ─ ─ ─ ─ ┐
  │   + New list  │
  └ ─ ─ ─ ─ ─ ─ ─ ┘
```

**List detail**

```
[← All lists]                                   ◈ BUCKETLIST
┌─────────────────────────────────────────────────────────────┐
│  [cover art, dark gradient]                                 │
│  ◈ LIST                 [◯ 40% LIST PROGRESS]               │
│  豆瓣电影 250            2 of 5 items done                   │
│  description                                                │
│  [Edit list] [Delete list]                                  │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ [🔍 Search this list…]  [All|Active|Completed] [sort ▾] [+ Add item] │
└─────────────────────────────────────────────────────────────┘
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ ○ Item title │ │ ✓ Item title │ │ ○ Item title │
│ notes …      │ │ notes …      │ │ notes …      │
│ [High] date  │ │ [Completed]  │ │ [Medium]     │
└──────────────┘ └──────────────┘ └──────────────┘
```

**Mobile (<640px):** single column; hero stacks headline above full-width progress panel; toolbar stacks search, status chips, sort, then a full-width “Add item” button; cards go full-width; cover images remain 16:9-ish.

### 7.3 Key interactions

- **Overview → list**: click a list card (entire card is a button labelled `Open list "<title>"`); hover/focus lifts the card and zooms the cover slightly. Edit/delete icon buttons sit on the cover and don't trigger opening.
- **New list**: opens `ListDialog` (name, optional description, six-cover radio grid). Created list appears first in the grid and animates in.
- **Add item flow**: `AddItemDialog` with title (required), description, list select (defaults to the open list), target date, priority (defaults to low for a new item; edits keep the saved value) and an optional progress range (start, end, current). Enter submits; Esc/overlay closes; focus trapped; title autofocused.
- **Numeric progress flow:** fill start `0`, end `100`, current `23` → the card shows `23 / 100` and a 23% bar; the list and overall progress include that fraction. Editing current to `100` marks the item complete automatically; ticking the checkbox jumps current to `end`, unticking resets it to `start`. Clearing the range fields removes the range while keeping the item.
- **Complete flow:** checkbox triggers subtle check animation + confetti burst (respects `prefers-reduced-motion`); progress ring/bars update.
- **Delete flows:** item delete asks confirmation; list delete asks confirmation and states how many items will be deleted with it.
- **Language switch:** the globe toggle in the hero flips every label, dialog, validation message, announcement and date format between English and 中文 instantly; the choice is persisted and `document.documentElement.lang` becomes `en` or `zh-CN`.
- **Empty states:** no lists → “Start your first list” panel with idea chips (“豆瓣电影 250”, “Places to visit”, “Books to read”) and Create CTA; empty list → “This list is waiting for its first item”; no filter matches → “No items match your filters” + Clear filters.

### 7.4 Responsive & accessibility

- Mobile-first breakpoints `sm 640`, `md 768`, `lg 1024`, `xl 1280`; container `max-w-6xl`.
- Keyboard: all controls reachable; visible focus rings; dialogs set `aria-modal`, trap focus and restore focus; card actions and checkboxes have descriptive `aria-label`s; progress bars expose `role="progressbar"` with `aria-valuenow`; list covers have empty `alt` (decorative) while titles carry meaning.
- Screen readers: `aria-live="polite"` status region announces add/update/move/delete/open/import/export messages in the active language; progress summaries are live regions; `<html lang>` follows the selected language (`en` / `zh-CN`).
- Contrast ≥ 4.5:1 for body text; priority/completed states always have text labels, not colour alone.
- `prefers-reduced-motion` disables card animation, confetti, transforms and progress transitions.

---

## 8. User Flows

1. **First visit:** empty overview → hero shows “No items yet” → “Create your first list” → dialog → list card appears showing “No items yet”, 0 items, 0%.
2. **Add a list like “豆瓣电影 250”:** New list → name, optional description, choose Cosmos cover → Create list → card appears.
3. **Add items inside a list:** open card → “Add your first item” → fill title/priority/date/notes → item appears in list grid; list banner progress updates.
4. **Check progress from outside:** tick items complete inside the list → go back via “All lists” → list card shows `completed of total done · percent` and the progress bar; hero shows overall percent and totals across lists.
5. **Organize:** search / status / sort inside a list; edit an item and move it to another list; edit a list's name/description/cover; delete item/list with confirmation.
6. **Return visit:** state rehydrates from `localStorage` (or migrates v1/v2/v3 data); theme and language restored; overview shows all lists.
7. **Backup / restore:** header download exports v4 JSON; upload validates and asks for confirmation before replacing data; v1/v2/v3 backups are upgraded on import.
8. **Language:** click EN / 中文 in the hero → all UI copy, dates, validation messages and screen-reader labels switch immediately → reload restores the same language from persisted state → a v4 backup carries the language to another browser.
9. **Partial progress:** edit an item to set start 0 / end 100 / current 23 → item card and list card show 23% → update current later to 100 → item becomes completed and list progress increases accordingly.

---

## 9. Testing Strategy

- **Unit (Vitest):** `reducer.ts` (item + list + language actions, progress range validation, completion sync, cascade delete, moves, reset), `selectors.ts` (filter/sort, weighted stats with partial progress, per-list stats), `storage.ts` (v4 validation, v3/v2/v1 migration, legacy key loading, strict backup parsing including progress ranges, serialization), `persistence.ts` (unsupported/granted/denied/exception paths), `i18n/translations.test.ts` (every key present in both languages, matching placeholders, interpolation), `utils/dates.test.ts` (localized date formats), `utils/progress.test.ts` (fractions, clamping, defaults).
- **Component (React Testing Library):** `AddItemDialog` validation/prefill/list selection/progress-range validation, `ListDialog` validation/cover selection/edit prefill, `ItemCard` rendering/callbacks/progress bar, `DataActions` import rejection/confirmation/cancel/export/legacy upgrade, `StorageStatus` (confirmation when persisted, silent on declined/unsupported requests, save-failure alert).
- **Integration:** `App.test.tsx` creates a list, adds two items, completes one, returns to the overview and asserts the list card and overall progress are computed from the items; a second test switches the UI to Chinese and back, checking translated copy and `<html lang>`; a third test adds an item with start 0 / end 100 / current 23 and verifies 23% on the item, list and overview.
- **Hosting/auth:** `auth/staticWebAppConfig.test.ts` validates the SWA route rules (`owner`-only catch-all, anonymous `/auth/*` and `/.auth/*`, blocked non-Microsoft providers, 401 → login page, 403 → unauthorized page) and the shipped auth pages; `components/AuthMenu.test.tsx` covers no-request local mode, signed-in display/sign-out link, and empty session handling.
- **Cloud sync:** `store/cloudSync.test.ts` covers canonical hashing, sync-meta persistence, and every `decideSync` branch (empty cloud, local/remote adoption, push when local changed, first-sync and ETag conflicts); `api/test/helpers.test.mjs` (run in the Node environment) covers principal parsing, owner checks, the multi-signal dev-bypass guard, v4 payload validation and blob paths. Manual full-stack verification against Azurite + Functions Core Tools + Vite used three isolated Chrome profiles: initial push, a fresh browser restoring cloud data, cross-device ETag adoption, both conflict choices, first-sync conflict, and convergence.
- **Visual/manual:** light/dark, desktop/mobile widths, seeded overview and list detail (rendered via headless Chrome during development).

---

## 10. Future Enhancements

- Real-time multi-device updates (push/websocket) and per-item three-way merge instead of a whole-document conflict choice.
- Blob versioning / soft-delete history browser and one-click restore from cloud.
- Drag-and-drop reordering of lists and items; moving items by drag.
- Custom cover uploads / colour pickers; more built-in artwork.
- Target-date reminders & “overdue/soon” badges.
- CSV export / read-only share links.
- Gamification: streaks, milestone badges, yearly recap.

---

## 11. Resolved Decisions

- **Priority** stays — low cost, high sort utility.
- Filter/search/sort preferences are **not** persisted — lists open showing everything.
- Custom categories are gone; **user-defined lists** replace them, with per-list covers and item-derived progress shown both inside and outside the list.
- Covers use bundled SVG artwork instead of remote images so the app stays fully offline and needs no image hosting.
- **English and 中文** are the supported languages. The UI is auto-detected from the browser on first visit, can be switched any time from the hero, is stored in `PersistedState.language`, and travels with v3 backups. All copy lives in the typed dictionary in `src/i18n/translations.ts`; adding another language means adding a dictionary entry and a `Language` union member.
- The brand label is localized as **BucketList** (English) / **愿望清单** (中文), including `document.title` and both in-app brand labels (hero pill and list-detail header).
- **Optional numeric progress ranges** are per item (`progress: { start, end, current? }`). Lists and overall progress use the average of item progress fractions, so a book read to page 23 of 100 contributes 23%. Completion is derived from the range; items without a range behave exactly as before (0% or 100%). Stored under schema v4.
- **Cloud sync** stores the whole v4 document as one JSON blob per owner (`<prefix>/users/<sha256(userId)>/state.json`) with ETag optimistic concurrency rather than per-entity rows or a relational database. Local storage remains the immediate source of truth and works offline; first-sync and concurrent-edit conflicts ask the owner to choose cloud or local, with no automatic merge. The API uses the existing SWA `owner` role.
- **Local cloud development** uses Azurite (`bucketlist-dev`, prefix `dev`) and a dev auth bypass that is ignored on Azure; plain `npm run dev` makes no cloud requests.

---

## 12. Hosting & access control (Azure Static Web Apps)

The app is a static Vite build (`dist`) and can be hosted on Azure Static Web Apps (SWA). Authentication is handled entirely at the SWA edge — the React app never implements login, stores tokens or handles passwords.

### Route rules (`public/staticwebapp.config.json`, copied to `dist`)

- `/*` requires the custom role `owner`; anonymous visitors receive `401`, which is overridden to a `302` redirect to `/auth/login.html`.
- `/auth/*` (login page, unauthorized page, shared CSS) and `/.auth/*` are accessible to `anonymous` so the login flow works.
- Built-in providers other than Microsoft Entra ID are blocked with `404` (`/.auth/login/github`, `google`, `facebook`, `twitter`, `x`); `/.auth/login/aad` remains the only sign-in route.
- Authenticated users who lack `owner` receive `403`, rewritten to `/auth/unauthorized.html` (shows the signed-in account and a sign-out / switch-account link).
- Global security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.

### Static auth pages

- `/auth/login.html`: branded bilingual page; primary action goes to `/.auth/login/aad?post_login_redirect_uri=/`. If the visitor is already an `owner`, it offers a direct link into the app instead.
- `/auth/unauthorized.html`: branded bilingual page for signed-in non-owners; reads `/.auth/me` to show the current account and links to `/.auth/logout?post_logout_redirect_uri=/auth/login.html`.
- Both pages are self-contained (inline JS + `/auth/auth.css`) and follow the browser language (`zh*` → 中文, otherwise English), light/dark via `prefers-color-scheme`.

### In-app account menu

- `useStaticWebAuthUser` calls `/.auth/me` (with `credentials: "same-origin"`) only when `import.meta.env.PROD` is true; local `npm run dev`, tests and non-SWA hosts stay auth-free and make no auth request.
- When a principal is returned, `AuthMenu` (in the hero controls) shows `userDetails` (the invited Microsoft account email) on wide screens and a sign-out link; otherwise it renders nothing.

### Azure setup (one-time, done by the owner)

1. Create a Static Web App (Free plan is sufficient for built-in auth, custom-role invitations, route rules and managed Functions) connected to the GitHub repo: app location `/`, API location `api`, output location `dist`. Azure creates/uses the GitHub Actions workflow; this repo's workflow deploys the API from `api/`.
2. Open the site: anonymous visits redirect to `/auth/login.html`. Sign in with Microsoft — until invited, the site shows the unauthorized page.
3. In the SWA resource → **Settings → Role Management → Invite**: authorization provider **Microsoft Entra ID**, invitee details = the Microsoft account email, domain = the site domain, role = `owner`, expiry ≤ 168 hours, generate and open the invitation link while signed in with that account. The account then receives the `owner` role and can enter the app.
4. Verify: sign out → login page; sign in with a different Microsoft account → unauthorized page; `/` loads only for the invited account. `npm run dev` stays login-free for local development.

SWA's preconfigured Microsoft Entra ID provider accepts any Microsoft account for authentication; authorization is enforced by the invitation-only `owner` role (other accounts get `403`). Restricting sign-in to one Entra tenant at the identity-provider level requires SWA Standard with a custom Entra ID registration. Invitations are provider-specific, so blocking GitHub/Google/etc. does not affect the Microsoft Entra ID invitation flow.

Auth protects access to the deployed app and API; it does not by itself move data to the cloud. Each browser origin keeps its own `localStorage`. With the cloud sync API deployed and configured, the same signed-in owner can restore their document on another browser/device through the cloud copy (§13). Without it (including plain `npm run dev`), each origin stays independent; use JSON export/import to move data between them. Local builds do not enforce SWA route rules or expose `/.auth/me`; use SWA CLI if you need to emulate the rules locally.

---

## 13. Cloud sync (Azure Functions + Blob Storage)

Cloud sync is optional and only activates when `/api/state` is reachable. It keeps the existing local-first behavior: every edit is saved to `localStorage` immediately, while the same v4 document is backed up to and restored from private Azure Blob Storage.

### API

- `api/` is a Node 22 Functions app (`@azure/functions` v4 programming model), deployed as the Static Web App's managed API (`api_location: "api"` in the GitHub Actions workflow; `platform.apiRuntime: "node:22"` in `public/staticwebapp.config.json`).
- `GET /api/state` returns `{ state, etag, updatedAt }`; `state` and `etag` are `null` when no cloud document exists. `PUT /api/state` accepts `{ state, etag }` and returns `{ etag, updatedAt }`. A missing or stale ETag condition returns `409` with `{ error: "conflict", state, etag, updatedAt }`; invalid payloads return `400`, documents over 1 MB return `413`, missing credentials `401`, and non-owners `403`.
- `x-ms-client-principal` (base64 JSON provided by SWA) is decoded server-side; the function requires the `owner` role even though SWA already gates the route. The blob name is `<prefix>/users/<sha256(userId)>/state.json` (defaults: container `bucketlist`, prefix `prod`), so the user id/email never appears in the path. Container creation is `createIfNotExists`, and writes are conditional: `If-Match` for updates, `If-None-Match: *` for creation.
- **Version backups** (`api/src/lib/store.js`): `writeState` reads the current blob first, validates the conditional ETag (`ConditionNotMet` 412 on mismatch; `BlobAlreadyExists` 409 when a null ETag meets an existing blob), and compares canonical JSON. Only when an existing document's content changes does it upload the previous document to `<prefix>/backups/users/<sha256(userId)>/state-<UTC timestamp>-<8 random hex>.json` (for example `state-2026-12-30T14-22-31-123Z-ab12cd34.json`) in the same private container before overwriting `state.json`. First writes and no-op writes create no backup. A backup upload failure aborts the overwrite; if the later main upload fails, an extra valid backup may remain. Backups are full v4 JSON documents and are never pruned automatically.
- `api/src/lib/validate.js` mirrors the client's v4 schema (ids, list/item references, themes, languages, covers, progress ranges, timestamps) and the API rejects malformed state before writing. `api/src/lib/paths.js` normalizes container/prefix settings and hashes the principal id.
- `BUCKETLIST_STORAGE_CONNECTION` (fallback `AzureWebJobsStorage`) and `BUCKETLIST_STORAGE_CONTAINER` / `BUCKETLIST_STORAGE_PREFIX` are server-side app settings. `BUCKETLIST_DEV_AUTH_BYPASS=true` is honored only when `WEBSITE_INSTANCE_ID` and `WEBSITE_SITE_NAME` are absent and `AZURE_FUNCTIONS_ENVIRONMENT` is not `Production`, so it cannot bypass auth on Azure.
- `api/test/helpers.test.mjs` covers principal parsing, owner checks, the dev-bypass guards, schema validation and blob naming. The API and browser flows were also smoke-tested manually against Azurite + Functions Core Tools + Vite.

### Client behavior (`src/store/cloudSync.ts`, `src/hooks/useCloudSync.ts`)

- `localStorage` stays the immediate source of truth; a `bucketlist:sync` record stores the last successfully synced ETag and a canonical 64-bit FNV-1a hash of the document. Changes are pushed about one second after the last edit; bootstrap `GET` runs on mount, and offline/online/visibility transitions retry.
- Pure `decideSync(local, meta, remote)` policy:
  - no cloud document → push local (creates it);
  - no sync record and local empty → adopt cloud; no sync record and both sides have data → `first-sync` conflict;
  - same ETag → push only if local content changed; otherwise synced;
  - new ETag → adopt cloud if local is unchanged since the last sync; otherwise an `update` conflict.
- Adopting cloud data dispatches `IMPORT_STATE`; conflicts open `CloudSyncDialog` with list/item counts and two choices: **Use cloud data** (import the remote document) or **Overwrite cloud with this browser** (conditional PUT with the remote ETag). There is no automatic merge; after resolving, the local sync record is updated and the local copy continues as usual.
- Statuses: `checking`, `unavailable` (shown as **Local only**), `syncing` (shown as **Saving…**), `synced`, `offline`, `conflict`, `error`. `CloudSyncStatus` is rendered in the overview masthead and list-detail top bar; a local edit flips the label to **Saving…** immediately, before the one-second push debounce completes. The list-detail top bar keeps the short label visible on mobile as well.
- The client never sees the storage connection string, and the API requires the same `owner` role; the feature is scoped to the existing single-user deployment.

### Local development

`npm run dev:full` runs Azurite (`azurite-blob --silent --location .azurite`), the local Functions API (`func start --port 7071` inside `api/`) and Vite (`/api` proxied to `127.0.0.1:7071`) concurrently. The gitignored `api/local.settings.json` (copied from `api/local.settings.sample.json`) uses `UseDevelopmentStorage=true`, container `bucketlist-dev`, prefix `dev`, and the dev auth bypass. This keeps local data separate from production (`bucketlist`/`prod` on Azure) and works with the same frontend code. `npm run dev` alone remains pure-local.

### Azure setup

Store the connection string in the Static Web App's server-side environment variables (`BUCKETLIST_STORAGE_CONNECTION`), optionally set `BUCKETLIST_STORAGE_CONTAINER=bucketlist` and `BUCKETLIST_STORAGE_PREFIX=prod`, and let the existing GitHub Actions workflow deploy the API. The Storage account should be Standard LRS with HTTPS-only, TLS 1.2+ and public blob access disabled; the container is private and is created by the API on first write if it does not exist. Blob versioning/soft delete can be enabled for history but are not required.

### Known limits

- Sync is a single whole-document snapshot per owner, not a CRDT or real-time merge. Two devices editing between syncs produce an explicit conflict dialog; the chosen side overwrites the other.
- Other devices' changes appear at bootstrap/reconnect or when a push detects a new ETag; there is no push channel between open tabs.
- The API rejects documents over 1 MB. Export JSON backups remain the way to keep history or move data between accounts; automatic version backups are per-user and accumulate until deleted or handled by a Blob Storage lifecycle rule.
- Restoring a version backup has no dedicated UI: download a backup blob and import it through **Import backup** (preferred, so the browser's local cache is updated and syncs the restored document back), or replace `state.json` directly and clear that browser's local data before reloading.
