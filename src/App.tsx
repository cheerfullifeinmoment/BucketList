import { ArrowLeft, ListChecks, Pencil, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AddItemDialog } from "./components/AddItemDialog";
import { CloudSyncDialog } from "./components/CloudSyncDialog";
import { CloudSyncStatus } from "./components/CloudSyncStatus";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { Header } from "./components/Header";
import { ItemList } from "./components/ItemList";
import { ListDialog } from "./components/ListDialog";
import { ListsOverview } from "./components/ListsOverview";
import { ProgressRing } from "./components/ProgressRing";
import { StorageStatus } from "./components/StorageStatus";
import { Toolbar } from "./components/Toolbar";
import { getCover } from "./constants/covers";
import { useBucketList } from "./hooks/useBucketList";
import { translate } from "./i18n/translations";
import { useI18n } from "./i18n/useI18n";
import { BucketListProvider } from "./store/BucketListContext";
import { selectStats, selectVisibleItems } from "./store/selectors";
import type { BucketItem, FilterState, GoalList, ItemDraft, ListDraft } from "./types";

const DEFAULT_FILTERS: FilterState = {
  search: "",
  status: "all",
  sort: "newest",
};

function BucketListView() {
  const { lists, items, dispatch } = useBucketList();
  const { language, t, formatCount } = useI18n();
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BucketItem | null>(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<BucketItem | null>(null);
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [editingList, setEditingList] = useState<GoalList | null>(null);
  const [pendingDeleteList, setPendingDeleteList] = useState<GoalList | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    document.title = translate(language, "brand.name");
  }, [language]);

  const selectedList = useMemo(() => lists.find((list) => list.id === selectedListId) ?? null, [lists, selectedListId]);

  const listItems = useMemo(
    () => (selectedList ? items.filter((item) => item.listId === selectedList.id) : []),
    [items, selectedList],
  );
  const listStats = useMemo(() => selectStats(listItems), [listItems]);
  const visibleItems = useMemo(() => selectVisibleItems(listItems, filters), [listItems, filters]);
  const listOptions = useMemo(() => lists.map(({ id, title }) => ({ id, title })), [lists]);

  const updateFilters = (patch: Partial<FilterState>) => setFilters((prev) => ({ ...prev, ...patch }));
  const clearFilters = () => setFilters(DEFAULT_FILTERS);

  const openList = (list: GoalList) => {
    setSelectedListId(list.id);
    setFilters(DEFAULT_FILTERS);
    setAnnouncement(t("announce.listOpened", { title: list.title }));
  };

  const backToLists = () => {
    setSelectedListId(null);
    setFilters(DEFAULT_FILTERS);
  };

  const openCreateList = () => {
    setEditingList(null);
    setListDialogOpen(true);
  };

  const openEditList = (list: GoalList) => {
    setEditingList(list);
    setListDialogOpen(true);
  };

  const closeListDialog = () => {
    setListDialogOpen(false);
    setEditingList(null);
  };

  const submitList = (values: ListDraft) => {
    if (editingList) {
      dispatch({ type: "UPDATE_LIST", payload: { id: editingList.id, patch: values } });
      setAnnouncement(t("announce.listUpdated", { title: values.title }));
    } else {
      dispatch({ type: "ADD_LIST", payload: values });
      setAnnouncement(t("announce.listCreated", { title: values.title }));
    }
    closeListDialog();
  };

  const confirmDeleteList = () => {
    if (!pendingDeleteList) return;
    const count = items.filter((item) => item.listId === pendingDeleteList.id).length;
    const title = pendingDeleteList.title;
    dispatch({ type: "DELETE_LIST", payload: { id: pendingDeleteList.id } });
    if (selectedListId === pendingDeleteList.id) setSelectedListId(null);
    setAnnouncement(t("announce.listDeleted", { title, items: formatCount("item", count) }));
    setPendingDeleteList(null);
  };

  const openAddItem = () => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  const openEditItem = (item: BucketItem) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const closeItemDialog = () => {
    setDialogOpen(false);
    setEditingItem(null);
  };

  const submitItem = (values: ItemDraft) => {
    if (editingItem) {
      dispatch({
        type: "UPDATE_ITEM",
        payload: { id: editingItem.id, patch: { ...values, progress: values.progress ?? null } },
      });
      if (editingItem.listId !== values.listId) {
        const target = lists.find((list) => list.id === values.listId);
        setAnnouncement(
          t("announce.itemMoved", { title: values.title, list: target?.title ?? t("common.anotherList") }),
        );
      } else {
        setAnnouncement(t("announce.itemUpdated", { title: values.title }));
      }
    } else {
      dispatch({ type: "ADD_ITEM", payload: values });
      const target = lists.find((list) => list.id === values.listId);
      setAnnouncement(t("announce.itemAdded", { title: values.title, list: target?.title ?? t("common.yourList") }));
    }
    closeItemDialog();
  };

  const toggleItem = (id: string) => {
    const item = items.find((candidate) => candidate.id === id);
    dispatch({ type: "TOGGLE_COMPLETE", payload: { id } });
    if (item) {
      setAnnouncement(
        item.completed
          ? t("announce.itemMarkedActive", { title: item.title })
          : t("announce.itemMarkedComplete", { title: item.title }),
      );
    }
  };

  const confirmDeleteItem = () => {
    if (!pendingDeleteItem) return;
    dispatch({ type: "DELETE_ITEM", payload: { id: pendingDeleteItem.id } });
    setAnnouncement(t("announce.itemRemoved", { title: pendingDeleteItem.title }));
    setPendingDeleteItem(null);
  };

  const handleImported = () => {
    setSelectedListId(null);
    setFilters(DEFAULT_FILTERS);
  };

  const cover = selectedList ? getCover(selectedList.cover) : null;
  const pendingDeleteListCount = pendingDeleteList
    ? items.filter((item) => item.listId === pendingDeleteList.id).length
    : 0;
  const listProgressText =
    listStats.total === 0
      ? t("list.noItems")
      : t(listStats.total === 1 ? "list.progressCounts.one" : "list.progressCounts.other", {
          completed: listStats.completed,
          total: listStats.total,
        });

  return (
    <div className="relative min-h-screen overflow-hidden text-slate-900 transition-colors dark:text-slate-100">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-indigo-300/40 blur-3xl dark:bg-indigo-600/20" />
        <div className="absolute -right-32 top-40 h-[30rem] w-[30rem] rounded-full bg-amber-200/50 blur-3xl dark:bg-fuchsia-700/10" />
        <div className="absolute bottom-0 left-1/3 h-[26rem] w-[26rem] rounded-full bg-sky-200/40 blur-3xl dark:bg-sky-700/10" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        {selectedList && cover ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={backToLists}
                className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/70 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur transition hover:-translate-x-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 motion-reduce:transition-none motion-reduce:hover:translate-x-0 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {t("list.back")}
              </button>
              <div className="flex items-center gap-3">
                <CloudSyncStatus />
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("brand.name")}
                </span>
              </div>
            </div>

            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_30px_80px_-40px_rgba(30,27,75,0.85)] sm:rounded-[2.5rem]">
              <img src={cover.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-slate-950/35" aria-hidden="true" />
              <div
                className="absolute inset-0 bg-gradient-to-tr from-slate-950/90 via-slate-950/45 to-transparent"
                aria-hidden="true"
              />
              <div className="relative flex flex-col gap-8 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between lg:p-10">
                <div className="max-w-2xl text-white">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/85 backdrop-blur-md">
                    <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("list.badge")}
                  </span>
                  <h1 className="mt-4 break-words font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                    {selectedList.title}
                  </h1>
                  {selectedList.description && (
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                      {selectedList.description}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditList(selectedList)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("list.edit")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteList(selectedList)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-rose-600/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("list.delete")}
                    </button>
                  </div>
                </div>

                <div
                  className="flex items-center gap-4 rounded-3xl border border-white/15 bg-white/10 px-5 py-4 text-white shadow-lg shadow-slate-950/10 backdrop-blur-md"
                  aria-live="polite"
                >
                  <ProgressRing percent={listStats.percent} size={72} strokeWidth={7} tone="inverse" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">
                      {t("list.progressTitle")}
                    </p>
                    <p className="mt-0.5 text-3xl font-semibold tracking-tight">{listStats.percent}%</p>
                    <p className="text-xs text-white/75">{listProgressText}</p>
                  </div>
                </div>
              </div>
            </section>

            <Toolbar filters={filters} onFiltersChange={updateFilters} onAdd={openAddItem} />

            <main>
              <ItemList
                items={visibleItems}
                hasAnyItems={listItems.length > 0}
                onAdd={openAddItem}
                onClearFilters={clearFilters}
                onToggle={toggleItem}
                onEdit={openEditItem}
                onDelete={setPendingDeleteItem}
              />
            </main>
          </div>
        ) : (
          <>
            <Header onAnnounce={setAnnouncement} onImported={handleImported} />
            <div className="mt-4">
              <StorageStatus />
            </div>
            <ListsOverview
              lists={lists}
              items={items}
              onCreate={openCreateList}
              onOpen={openList}
              onEdit={openEditList}
              onDelete={setPendingDeleteList}
            />
          </>
        )}
      </div>

      <ListDialog
        open={listDialogOpen}
        mode={editingList ? "edit" : "add"}
        initialValue={editingList ?? undefined}
        onClose={closeListDialog}
        onSubmit={submitList}
      />

      <CloudSyncDialog />

      <AddItemDialog
        open={dialogOpen}
        mode={editingItem ? "edit" : "add"}
        initialValue={editingItem ?? undefined}
        lists={listOptions}
        defaultListId={selectedListId ?? undefined}
        onClose={closeItemDialog}
        onSubmit={submitItem}
      />

      <ConfirmDialog
        open={pendingDeleteItem !== null}
        title={t("confirm.deleteItem.title")}
        message={pendingDeleteItem ? t("confirm.deleteItem.message", { title: pendingDeleteItem.title }) : ""}
        confirmLabel={t("confirm.deleteItem.confirm")}
        onConfirm={confirmDeleteItem}
        onCancel={() => setPendingDeleteItem(null)}
      />

      <ConfirmDialog
        open={pendingDeleteList !== null}
        title={t("confirm.deleteList.title")}
        message={
          pendingDeleteList
            ? t("confirm.deleteList.message", {
                title: pendingDeleteList.title,
                items: formatCount("item", pendingDeleteListCount),
              })
            : ""
        }
        confirmLabel={t("confirm.deleteList.confirm")}
        onConfirm={confirmDeleteList}
        onCancel={() => setPendingDeleteList(null)}
      />

      <div aria-live="polite" role="status" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BucketListProvider>
      <BucketListView />
    </BucketListProvider>
  );
}
