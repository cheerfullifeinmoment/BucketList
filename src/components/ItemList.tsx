import { useI18n } from "../i18n/useI18n";
import type { BucketItem } from "../types";
import { EmptyState } from "./EmptyState";
import { ItemCard } from "./ItemCard";

interface ItemListProps {
  items: BucketItem[];
  hasAnyItems: boolean;
  onAdd: () => void;
  onClearFilters: () => void;
  onToggle: (id: string) => void;
  onEdit: (item: BucketItem) => void;
  onDelete: (item: BucketItem) => void;
}

export function ItemList({ items, hasAnyItems, onAdd, onClearFilters, onToggle, onEdit, onDelete }: ItemListProps) {
  const { t } = useI18n();

  if (!hasAnyItems) {
    return <EmptyState variant="empty" onAdd={onAdd} onClearFilters={onClearFilters} />;
  }

  if (items.length === 0) {
    return <EmptyState variant="no-results" onAdd={onAdd} onClearFilters={onClearFilters} />;
  }

  return (
    <ul className="mt-6 grid items-start gap-3 min-[1200px]:grid-cols-2" aria-label={t("items.listAria")}>
      {items.map((item) => (
        <li
          key={item.id}
          className="overflow-hidden rounded-[1.25rem] border border-paper-line bg-paper-card shadow-paper"
        >
          <ItemCard item={item} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
        </li>
      ))}
    </ul>
  );
}
