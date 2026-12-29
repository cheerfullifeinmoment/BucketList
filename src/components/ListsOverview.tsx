import { Plus } from "lucide-react";
import { useMemo } from "react";
import { getCover } from "../constants/covers";
import type { TranslationKey } from "../i18n/translations";
import { useI18n } from "../i18n/useI18n";
import { selectListsWithStats, selectStats } from "../store/selectors";
import type { BucketItem, GoalList } from "../types";
import { ListCard } from "./ListCard";

interface ListsOverviewProps {
  lists: GoalList[];
  items: BucketItem[];
  onCreate: () => void;
  onOpen: (list: GoalList) => void;
  onEdit: (list: GoalList) => void;
  onDelete: (list: GoalList) => void;
}

const IDEA_KEYS: TranslationKey[] = ["lists.empty.idea1", "lists.empty.idea2", "lists.empty.idea3"];

export function ListsOverview({ lists, items, onCreate, onOpen, onEdit, onDelete }: ListsOverviewProps) {
  const { t, formatCount } = useI18n();
  const summaries = useMemo(() => selectListsWithStats(lists, items), [lists, items]);
  const overall = useMemo(() => selectStats(items), [items]);

  return (
    <section aria-labelledby="lists-heading" className="mt-8 sm:mt-10">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">{t("list.collections")}</p>
          <h2
            id="lists-heading"
            className="mt-2 font-serif text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl"
          >
            {t("list.heading")}
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            {t("list.summary", {
              lists: formatCount("list", lists.length),
              items: formatCount("item", overall.total),
              completed: overall.completed,
            })}
          </p>
        </div>
        {lists.length > 0 && (
          <button type="button" onClick={onCreate} className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("list.new")}
          </button>
        )}
      </div>

      {lists.length === 0 ? (
        <div className="mt-8 rounded-[1.5rem] border border-dashed border-paper-line bg-paper-card/60 px-6 py-16 text-center">
          <div className="relative mx-auto mb-6 h-32 w-48 sm:h-36 sm:w-56" aria-hidden="true">
            <img
              src={getCover("lagoon").src}
              alt=""
              className="absolute left-3 top-5 h-20 w-14 -rotate-[10deg] rounded-[1rem] border-[4px] border-paper-card object-cover shadow-print sm:h-24 sm:w-16"
            />
            <img
              src={getCover("cosmos").src}
              alt=""
              className="absolute left-1/2 top-0 h-24 w-16 -translate-x-1/2 rounded-[1rem] border-[4px] border-paper-card object-cover shadow-paper sm:h-28 sm:w-20"
            />
            <img
              src={getCover("forest").src}
              alt=""
              className="absolute right-3 top-5 h-20 w-14 rotate-[10deg] rounded-[1rem] border-[4px] border-paper-card object-cover shadow-print sm:h-24 sm:w-16"
            />
          </div>
          <h3 className="font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {t("lists.empty.title")}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{t("lists.empty.description")}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {IDEA_KEYS.map((key) => (
              <span
                key={key}
                className="rounded-full border border-paper-line bg-paper px-3 py-1 text-xs text-ink-soft"
              >
                {t(key)}
              </span>
            ))}
          </div>
          <button type="button" onClick={onCreate} className="btn-primary mt-7">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("lists.empty.cta")}
          </button>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {summaries.map(({ list, stats }) => (
            <li key={list.id} className="card-in">
              <ListCard list={list} stats={stats} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} />
            </li>
          ))}
          <li className="min-h-[19rem]">
            <button
              type="button"
              onClick={onCreate}
              className="group flex h-full min-h-[19rem] w-full flex-col items-center justify-center gap-3 rounded-[1.5rem] border border-dashed border-paper-line bg-paper/40 p-6 text-center transition duration-200 hover:-translate-y-1 hover:border-accent/50 hover:bg-paper-card hover:shadow-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.99] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-accent/30 bg-accent-soft text-accent transition group-hover:scale-105">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold text-ink">{t("list.new")}</span>
              <span className="max-w-[13rem] text-xs leading-relaxed text-ink-soft">
                {t("list.newTileDescription")}
              </span>
            </button>
          </li>
        </ul>
      )}
    </section>
  );
}
