import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AddItemDialog } from "./components/AddItemDialog";
import { BrandMark } from "./components/BrandMark";
import { CloudSyncDialog } from "./components/CloudSyncDialog";
import { CloudSyncStatus } from "./components/CloudSyncStatus";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { Header } from "./components/Header";
import { ItemList } from "./components/ItemList";
import { ListDialog } from "./components/ListDialog";
import { ListsOverview } from "./components/ListsOverview";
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
    <div className="relative min-h-screen overflow-hidden text-ink transition-colors">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-paper" aria-hidden="true">
        <div className="absolute inset-0 bg-grain opacity-[0.035] mix-blend-multiply dark:opacity-[0.05] dark:mix-blend-soft-light" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        {selectedList && cover ? (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={backToLists}
                className="btn-secondary hover:-translate-x-0.5 motion-reduce:hover:translate-x-0"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {t("list.back")}
              </button>
              <div className="flex items-center gap-3">
                <CloudSyncStatus />
                <BrandMark className="text-ink-soft" />
              </div>
            </div>

            <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
              <div className="min-w-0">
                <p className="eyebrow">{t("list.badge")}</p>
                <h1 className="mt-3 break-words font-serif text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl lg:text-6xl">
                  {selectedList.title}
                </h1>
                {selectedList.description && (
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft">{selectedList.description}</p>
                )}
                <div className="mt-6 flex flex-wrap gap-2">
                  <button type="button" onClick={() => openEditList(selectedList)} className="btn-secondary">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    {t("list.edit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteList(selectedList)}
                    className="btn-secondary border-red-700/20 text-red-800 hover:border-red-700/40 hover:bg-red-50 dark:border-red-400/20 dark:text-red-300 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {t("list.delete")}
                  </button>
                </div>
                <div className="mt-8 max-w-md border-t border-paper-line pt-5" aria-live="polite">
                  <p className="eyebrow">{t("list.progressTitle")}</p>
                  <div className="mt-3 flex items-end gap-4">
                    <span className="font-serif text-3xl font-semibold leading-none tracking-tight text-ink tabular-nums sm:text-4xl">
                      {listStats.percent}%
                    </span>
                    <span className="pb-0.5 text-sm text-ink-soft">{listProgressText}</span>
                  </div>
                  <div
                    className="mt-4 h-2 overflow-hidden rounded-full bg-ink/10"
                    role="progressbar"
                    aria-label={t("list.progressAria", { title: selectedList.title })}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={listStats.percent}
                  >
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out motion-reduce:transition-none"
                      style={{ width: `${listStats.percent}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="relative mx-auto w-full max-w-xl lg:justify-self-end">
                <div className="rotate-[0.8deg] overflow-hidden rounded-[1.5rem] border border-paper-line bg-paper-card p-2 shadow-paper-lg">
                  <img src={cover.src} alt="" className="aspect-[4/3] w-full rounded-[1.1rem] object-cover" />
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
