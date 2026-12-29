# BucketList — Design Document

> Status: **Implemented — Revision 2** (lists replace categories, illustrated covers, visual refresh).
> Scope: A single-page web app for collecting the things you want to see and do inside user-defined lists, tracking progress, and celebrating completions. Client-side only — no account, backend, or database.

---

## 1. Overview

**BucketList** helps a single user capture dreams and goals, group them into named lists (e.g. “豆瓣电影 250”, “Places to visit”, “Books to read”), track completion, and celebrate progress. It is a React single-page application with local persistence.

**Core value proposition:** _“Turn big dreams into a living checklist you actually finish.”_

### Goals

- Fast capture: add an item in under 5 seconds.
- Flexible organization: **user-defined lists replace the old fixed categories**.
- Clarity at a glance: overview cards show each list's item count and completion percentage derived from its items; the hero shows overall progress.
- Motivation: reward completion with satisfying visual feedback.
- Works offline: all artwork is bundled, state persists locally.
- Visually rich but calm: illustrated hero, cover art for lists, soft glass surfaces, warm light palette and deep dark palette.
- Accessible and responsive (mobile-first → desktop grid).

### Non-Goals (v1/v2)

- Multi-user collaboration, social sharing, or accounts.
- Server-side sync / cloud database.
- Native mobile app.
- File/image uploads for goals or custom cover uploads.

---

## 2. Tech Stack

| Concern            | Choice                                                        |
| ------------------ | ------------------------------------------------------------- |
| Framework          | **React 18** (function components + hooks)                    |
| Build tool         | **Vite**                                                      |
| Language           | **TypeScript** (strict mode)                                  |
| Styling            | **Tailwind CSS** (utility-first, dark mode via `class`)       |
| Icons              | `lucide-react`                                                |
| Artwork            | Hand-authored local SVG files in `src/assets/` (offline-safe) |
| State management   | `useReducer` + Context                                        |
| Persistence        | `localStorage`, schema version 2, v1 migration, JSON backups  |
| Testing            | Vitest + React Testing Library                                |
| Linting/formatting | ESLint + Prettier                                             |

---

## 3. Data Model (v2)

```ts
// src/types.ts

export type Priority = "low" | "medium" | "high";
export type Theme = "light" | "dark" | "system";
export type CoverId = "aurora" | "sunrise" | "lagoon" | "forest" | "blossom" | "cosmos";

export interface GoalList {
  id: string; // crypto.randomUUID()
  title: string; // required, 1–60 chars
  description?: string; // optional, 0–160 chars
  cover: CoverId; // built-in illustrated cover
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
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
  createdAt: string;
  updatedAt: string;
}

export interface ItemDraft {
  listId: string;
  title: string;
  description?: string;
  priority: Priority;
  targetDate?: string;
}
export interface ItemPatch {
  listId?: string;
  title?: string;
  description?: string;
  priority?: Priority;
  targetDate?: string;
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
  version: 2;
  lists: GoalList[];
  items: BucketItem[];
  theme: Theme;
}
```

### Built-in covers

| id        | Label   | Scene                             |
| --------- | ------- | --------------------------------- |
| `aurora`  | Aurora  | Northern lights over snowy peaks  |
| `sunrise` | Sunrise | Warm sun over layered hills       |
| `lagoon`  | Lagoon  | Turquoise sea with a sailboat     |
| `forest`  | Forest  | Misty pine forest with light rays |
| `blossom` | Blossom | Pink dawn and cherry branches     |
| `cosmos`  | Cosmos  | Nebula, ringed planet and stars   |

`DEFAULT_COVER_ID = "aurora"`. The hero uses its own `src/assets/hero.svg` (hot-air balloons at dusk).

> Filter/sort/search state is **ephemeral UI state**, reset when switching lists and on import, so a list always opens showing everything.

### Migration & compatibility

- **v1 → v2**: v1 items carried a fixed `category`. On load, each category that actually has items becomes a list with the same title and a mapped cover (`travel → lagoon`, `career → cosmos`, `adventure → forest`, `skills → sunrise`, `personal → blossom`). Items get `listId: "legacy-<category>"` and lose `category`. Categories with no items produce no lists.
- **Storage key**: v2 state is saved under `bucketlist:state`. If that key is missing, the app reads the legacy `bucketlist:v1` key, migrates it in memory, and leaves the old key untouched while the next save writes v2.
- **Backups**: exported backups are `{ version: 2, lists, items, theme }`. Import accepts v2 strictly (any malformed list/item, unknown cover, duplicate id or orphan item rejects the whole file) and accepts valid v1 backups by migrating them to lists.
- **Lenient local load**: malformed entries in stored v2 state are dropped individually instead of wiping everything; unknown covers fall back to `aurora`, unknown themes to `system`.

---

## 4. Architecture

```mermaid
flowchart TD
    App[App: overview / list detail] --> Header
    App --> StorageStatus
    App --> ListsOverview
    App --> Toolbar
    App --> ItemList
    App --> Dialogs[ListDialog / AddItemDialog / ConfirmDialog]
    Header --> Hero[hero.svg]
    Header --> DataActions
    Header --> ThemeToggle
    Header --> ProgressSummary
    ProgressSummary --> ProgressRing
    ListsOverview --> ListCard
    ListCard --> Covers[covers/*.svg]
    ItemList --> ItemCard
    App --> Provider[BucketListProvider]
    Provider --> Reducer[useReducer store]
    Reducer --> Storage[(localStorage)]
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
└─ src/
   ├─ main.tsx
   ├─ App.tsx                  # overview ↔ list detail, dialogs, announcements
   ├─ types.ts                 # GoalList, BucketItem, drafts, PersistedState v2
   ├─ assets/
   │  ├─ hero.svg              # hero illustration
   │  └─ covers/               # aurora, sunrise, lagoon, forest, blossom, cosmos
   ├─ constants/
   │  ├─ covers.ts             # COVERS, isCoverId, getCover
   │  └─ priorities.ts         # priority labels, badges, rank
   ├─ store/
   │  ├─ BucketListContext.tsx # provider, debounced save, pagehide flush, storageError
   │  ├─ context.ts
   │  ├─ reducer.ts            # item + list actions
   │  ├─ selectors.ts          # visible items, stats, per-list summaries
   │  ├─ storage.ts            # v2 validation, v1 migration, load/save/backup
   │  └─ persistence.ts        # navigator.storage.persist()/persisted() wrapper
   ├─ hooks/
   │  ├─ useBucketList.ts
   │  ├─ useTheme.ts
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
   │  ├─ AddItemDialog.tsx     # create/edit/move item; list select (no category)
   │  ├─ ItemList.tsx
   │  ├─ ItemCard.tsx
   │  ├─ EmptyState.tsx        # empty list / no search matches
   │  ├─ ConfirmDialog.tsx
   │  ├─ DataActions.tsx       # JSON export / import
   │  ├─ StorageStatus.tsx     # persistent storage + save-failure status
   │  └─ ThemeToggle.tsx
   ├─ utils/
   │  ├─ dates.ts
   │  └─ ids.ts
   └─ styles/index.css
```

---

## 5. State Management

Single reducer owns all domain state. Components dispatch actions; selectors derive views.

### Actions

| Action            | Payload          | Effect                                                                                       |
| ----------------- | ---------------- | -------------------------------------------------------------------------------------------- |
| `ADD_LIST`        | `ListDraft`      | Creates a list (trimmed title/description, cover, timestamps), prepends to `lists`           |
| `UPDATE_LIST`     | `{ id, patch }`  | Edits title/description/cover, refreshes `updatedAt`                                         |
| `DELETE_LIST`     | `{ id }`         | Removes the list **and all items whose `listId` matches**                                    |
| `ADD_ITEM`        | `ItemDraft`      | Creates an item in an existing list, prepends to `items`; ignored if the list is missing     |
| `UPDATE_ITEM`     | `{ id, patch }`  | Edits fields (including moving to another existing list via `listId`), refreshes `updatedAt` |
| `DELETE_ITEM`     | `{ id }`         | Removes the item                                                                             |
| `TOGGLE_COMPLETE` | `{ id }`         | Flips `completed`, sets/clears `completedAt`                                                 |
| `IMPORT_STATE`    | `PersistedState` | Replaces all lists, items and theme (used by import after confirmation)                      |
| `RESET`           | —                | Clears all lists and items, keeps theme                                                      |
| `SET_THEME`       | `{ theme }`      | Updates theme preference                                                                     |

### Derived selectors (`selectors.ts`)

- `selectVisibleItems(items, filters)` — applies search → status → sort (no category filter).
- `selectStats(items)` — `{ total, completed, active, percent }` for any set of items.
- `selectListsWithStats(lists, items)` — `ListSummary[]` (`{ list, stats }`): groups items by `listId` and computes each list's stats from the items that live inside it. Used by the overview; items pointing at missing lists are ignored.

### Persistence & data safety

- On mount: `loadState()` reads `bucketlist:state`; if missing, reads legacy `bucketlist:v1`; parses/migrates and falls back to the empty state on failures.
- On state change: debounced `saveState()` (150 ms). Returns success/failure; the provider tracks `storageError` and shows a warning telling the user to export a backup when saving fails.
- On `pagehide` / tab hidden: pending debounced write is flushed immediately.
- Persistent storage: `usePersistentStorage` checks `navigator.storage.persisted()` and, if not already persistent, calls `navigator.storage.persist()`. The request is best-effort: Chrome decides silently from site engagement and often declines on a fresh or local origin; denial and lack of support are normal outcomes and stay silent in the UI. `StorageStatus` shows only a small confirmation when storage is persisted, and a prominent warning when `localStorage` writes actually fail (`storageError`).
- Only `{ version, lists, items, theme }` is persisted; filters stay ephemeral.

---

## 6. Component Breakdown

| Component            | Responsibility                                                                                               | Key props / state                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `App`                | View switching between overview and list detail; dialogs; announcements                                      | —                                                                  |
| `Header`             | Hero artwork, brand, export/import & theme controls, overall progress                                        | `onAnnounce`, `onImported`                                         |
| `ProgressSummary`    | Glass card: overall ring, percent, completed/total, list count                                               | — (reads context)                                                  |
| `ProgressRing`       | SVG circular progress, `brand` or `inverse` tone                                                             | `percent`, `size`, `strokeWidth`, `tone`                           |
| `ListsOverview`      | “Your lists” heading, summary counts, New list CTA, card grid or empty state                                 | `lists`, `items`, callbacks                                        |
| `ListCard`           | Cover image, title/description, item-count chip, derived progress bar, edit/delete                           | `list`, `stats`, callbacks                                         |
| `ListDialog`         | Create/edit a list: name, description, cover radio grid                                                      | `open`, `mode`, `initialValue`, `onSubmit`, `onClose`              |
| `Toolbar`            | Search, status segmented control, sort select, “Add item”                                                    | `filters`, `onFiltersChange`, `onAdd`                              |
| `SearchInput`        | Search box with clear button                                                                                 | `value`, `onChange`                                                |
| `StatusSortControls` | All/Active/Completed toggle + sort dropdown                                                                  | `status`, `sort`, handlers                                         |
| `AddItemDialog`      | Create/edit/move an item: title, description, list select, target date, priority                             | `open`, `mode`, `initialValue`, `lists`, `defaultListId`, handlers |
| `ItemList`           | Grid of item cards, or empty state                                                                           | `items`, `hasAnyItems`, callbacks                                  |
| `ItemCard`           | Title, notes, priority/Completed badge, target date, checkbox, edit/delete                                   | `item`, callbacks                                                  |
| `EmptyState`         | Empty list vs no filter matches                                                                              | `variant`, `onAdd`, `onClearFilters`                               |
| `ConfirmDialog`      | Guards destructive delete (item or list)                                                                     | `open`, `title`, `message`, `onConfirm`, `onCancel`                |
| `DataActions`        | Export JSON backup / import with strict validation and confirmation                                          | `onAnnounce`, `onImported`                                         |
| `StorageStatus`      | Small confirmation when storage is persisted; save-failure alert (declined/unsupported requests stay silent) | — (reads context)                                                  |
| `ThemeToggle`        | Cycles light → dark → system                                                                                 | —                                                                  |

**Card interactions:** complete checkbox (optimistic instant + confetti unless reduced motion), hover/focus reveals edit/delete on items; list cards are opened by clicking anywhere on the card, with edit/delete icon buttons overlaid on the cover.

---

## 7. UI / UX Design

### 7.1 Visual direction

- **Mood:** warm, optimistic, “journey/adventure” without being childish — an illustrated dusk scene with floating hot-air balloons.
- **Artwork:** bundled local SVGs — one hero (`hero.svg`) and six list covers; list covers also appear in the cover picker of `ListDialog`.
- **Background:** warm paper `#f5f2ec` in light mode, deep navy `#070b17` in dark mode, with three fixed soft gradient blobs (indigo, amber/fuchsia, sky) blurred behind the content.
- **Surfaces:** `rounded-3xl`/`rounded-[2rem]` cards with `bg-white/70–85` + `backdrop-blur`, subtle borders and layered soft shadows; dark mode uses `white/5–10` glass and `slate-900/70`.
- **Primary action gradient:** indigo-600 → violet-600 (progress bars add fuchsia), white text, rounded-full buttons.
- **Typography:** serif display (`font-serif`) for hero headline, section titles, list titles and dialog titles; Inter/Segoe/system sans for UI text. Hero italic accent in amber.
- **Motion:** gentle card entrance (`card-in`), card lift on hover, cover image slow zoom on hover, progress width/ring transitions; all disabled under `prefers-reduced-motion`.

### 7.2 Layout

**Overview (desktop ≥1024px)**

```
┌─────────────────────────────────────────────────────────────┐
│  [hero illustration: dusk sky, balloons, mountains, lake]   │
│  ◈ BUCKETLIST                          [⬇] [⬆] [theme]     │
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
- **Add item flow**: `AddItemDialog` with title (required), description, list select (defaults to the open list), target date, priority. Enter submits; Esc/overlay closes; focus trapped; title autofocused.
- **Complete flow:** checkbox triggers subtle check animation + confetti burst (respects `prefers-reduced-motion`); progress ring/bars update.
- **Delete flows:** item delete asks confirmation; list delete asks confirmation and states how many items will be deleted with it.
- **Empty states:** no lists → “Start your first list” panel with idea chips (“豆瓣电影 250”, “Places to visit”, “Books to read”) and Create CTA; empty list → “This list is waiting for its first item”; no filter matches → “No items match your filters” + Clear filters.

### 7.4 Responsive & accessibility

- Mobile-first breakpoints `sm 640`, `md 768`, `lg 1024`, `xl 1280`; container `max-w-6xl`.
- Keyboard: all controls reachable; visible focus rings; dialogs set `aria-modal`, trap focus and restore focus; card actions and checkboxes have descriptive `aria-label`s; progress bars expose `role="progressbar"` with `aria-valuenow`; list covers have empty `alt` (decorative) while titles carry meaning.
- Screen readers: `aria-live="polite"` status region announces add/update/move/delete/open/import/export messages; progress summaries are live regions.
- Contrast ≥ 4.5:1 for body text; priority/completed states always have text labels, not colour alone.
- `prefers-reduced-motion` disables card animation, confetti, transforms and progress transitions.

---

## 8. User Flows

1. **First visit:** empty overview → hero shows “No items yet” → “Create your first list” → dialog → list card appears showing “No items yet”, 0 items, 0%.
2. **Add a list like “豆瓣电影 250”:** New list → name, optional description, choose Cosmos cover → Create list → card appears.
3. **Add items inside a list:** open card → “Add your first item” → fill title/priority/date/notes → item appears in list grid; list banner progress updates.
4. **Check progress from outside:** tick items complete inside the list → go back via “All lists” → list card shows `completed of total done · percent` and the progress bar; hero shows overall percent and totals across lists.
5. **Organize:** search / status / sort inside a list; edit an item and move it to another list; edit a list's name/description/cover; delete item/list with confirmation.
6. **Return visit:** state rehydrates from `localStorage` (or migrates v1 data); theme restored; overview shows all lists.
7. **Backup / restore:** header download exports v2 JSON; upload validates and asks for confirmation before replacing data; v1 backups are upgraded on import.

---

## 9. Testing Strategy

- **Unit (Vitest):** `reducer.ts` (item + list actions, cascade delete, moves, reset), `selectors.ts` (filter/sort/stats/per-list stats), `storage.ts` (v2 validation, v1→v2 migration, legacy key loading, strict backup parsing, serialization), `persistence.ts` (unsupported/granted/denied/exception paths).
- **Component (React Testing Library):** `AddItemDialog` validation/prefill/list selection, `ListDialog` validation/cover selection/edit prefill, `ItemCard` rendering/callbacks, `DataActions` import rejection/confirmation/cancel/export/legacy upgrade, `StorageStatus` (confirmation when persisted, silent on declined/unsupported requests, save-failure alert).
- **Integration:** `App.test.tsx` creates a list, adds two items, completes one, returns to the overview and asserts the list card and overall progress are computed from the items.
- **Visual/manual:** light/dark, desktop/mobile widths, seeded overview and list detail (rendered via headless Chrome during development).

---

## 10. Future Enhancements

- Accounts + cloud sync behind the same reducer interface.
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
