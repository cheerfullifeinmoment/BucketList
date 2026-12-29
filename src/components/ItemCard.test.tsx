import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BucketItem } from "../types";
import { ItemCard } from "./ItemCard";

const item: BucketItem = {
  id: "item-1",
  listId: "list-1",
  title: "Fly to Japan",
  description: "See cherry blossoms",
  priority: "high",
  completed: false,
  targetDate: "2027-04-01",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("ItemCard", () => {
  it("renders title, description, priority and formatted target date", () => {
    render(<ItemCard item={item} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Fly to Japan" })).toBeInTheDocument();
    expect(screen.getByText("See cherry blossoms")).toBeInTheDocument();
    expect(screen.getByText("High")).toBeInTheDocument();
    expect(screen.getByText("Apr 1, 2027")).toBeInTheDocument();
  });

  it("toggles completion from the checkbox", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<ItemCard item={item} onToggle={onToggle} onEdit={vi.fn()} onDelete={vi.fn()} />);

    const checkbox = screen.getByRole("checkbox", { name: /mark "fly to japan" as complete/i });
    expect(checkbox).toHaveAttribute("aria-checked", "false");
    await user.click(checkbox);

    expect(onToggle).toHaveBeenCalledWith("item-1");
  });

  it("calls edit and delete handlers with the item", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<ItemCard item={item} onToggle={vi.fn()} onEdit={onEdit} onDelete={onDelete} />);

    await user.click(screen.getByRole("button", { name: /edit "fly to japan"/i }));
    await user.click(screen.getByRole("button", { name: /delete "fly to japan"/i }));

    expect(onEdit).toHaveBeenCalledWith(item);
    expect(onDelete).toHaveBeenCalledWith(item);
  });

  it("renders completed items with a line-through title, checked checkbox and completed badge", () => {
    render(<ItemCard item={{ ...item, completed: true }} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("heading", { name: "Fly to Japan" })).toHaveClass("line-through");
    expect(screen.getByText("Completed")).toBeInTheDocument();
  });

  it("renders a numeric progress range on the card", () => {
    const book: BucketItem = { ...item, progress: { start: 0, end: 100, current: 23 } };
    render(<ItemCard item={book} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText("23 / 100")).toBeInTheDocument();
    expect(screen.getByText("23%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: /"fly to japan" progress: 23%/i })).toHaveAttribute(
      "aria-valuenow",
      "23",
    );
  });
});
