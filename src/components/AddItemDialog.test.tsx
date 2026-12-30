import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BucketItem } from "../types";
import { AddItemDialog } from "./AddItemDialog";

const lists = [
  { id: "list-1", title: "豆瓣电影 250" },
  { id: "list-2", title: "Travel" },
];

describe("AddItemDialog", () => {
  it("defaults new items to low priority", () => {
    render(<AddItemDialog open mode="add" lists={lists} onClose={vi.fn()} onSubmit={vi.fn()} />);

    expect(screen.getByRole("radio", { name: "Low" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Medium" })).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("radio", { name: "High" })).toHaveAttribute("aria-checked", "false");
  });

  it("shows a validation error when the title is empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AddItemDialog open mode="add" lists={lists} onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /add item/i }));

    expect(screen.getByText("Title is required.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits a trimmed draft with the selected list, priority and target date", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <AddItemDialog open mode="add" lists={lists} defaultListId="list-2" onClose={vi.fn()} onSubmit={onSubmit} />,
    );

    await user.type(screen.getByLabelText(/^title/i), "  Fly to Japan  ");
    await user.selectOptions(screen.getByLabelText(/^list/i), "list-1");
    await user.click(screen.getByRole("radio", { name: "High" }));
    fireEvent.change(screen.getByLabelText(/target date/i), { target: { value: "2027-04-01" } });
    await user.click(screen.getByRole("button", { name: /add item/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      listId: "list-1",
      title: "Fly to Japan",
      description: undefined,
      priority: "high",
      targetDate: "2027-04-01",
    });
  });

  it("prefills values in edit mode, keeps the item's list and saves changes", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const item: BucketItem = {
      id: "item-1",
      listId: "list-2",
      title: "Fly to Japan",
      description: "See cherry blossoms",
      priority: "high",
      completed: false,
      targetDate: "2027-04-01",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    render(
      <AddItemDialog
        open
        mode="edit"
        initialValue={item}
        lists={lists}
        defaultListId="list-1"
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    const titleInput = screen.getByLabelText(/^title/i);
    expect(titleInput).toHaveValue("Fly to Japan");
    expect(screen.getByLabelText(/description/i)).toHaveValue("See cherry blossoms");
    expect(screen.getByLabelText(/^list/i)).toHaveValue("list-2");
    expect(screen.getByRole("radio", { name: "High" })).toHaveAttribute("aria-checked", "true");

    await user.clear(titleInput);
    await user.type(titleInput, "See Japan in spring");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      listId: "list-2",
      title: "See Japan in spring",
      description: "See cherry blossoms",
      priority: "high",
      targetDate: "2027-04-01",
    });
  });

  it("asks for a list when none is available", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AddItemDialog open mode="add" lists={[]} onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/^title/i), "Orphan dream");
    await user.click(screen.getByRole("button", { name: /add item/i }));

    expect(screen.getByText("Choose a list.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("closes on Escape and on overlay click", () => {
    const onClose = vi.fn();
    render(<AddItemDialog open mode="add" lists={lists} onClose={onClose} onSubmit={vi.fn()} />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    const overlay = screen.getByRole("dialog").parentElement;
    expect(overlay).not.toBeNull();
    fireEvent.mouseDown(overlay as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("submits an optional numeric progress range", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AddItemDialog open mode="add" lists={lists} onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/^title/i), "Read Dune");
    await user.type(screen.getByLabelText("Start"), "0");
    await user.type(screen.getByLabelText("End"), "100");
    await user.type(screen.getByLabelText("Current"), "23");
    await user.click(screen.getByRole("button", { name: /add item/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      listId: "list-1",
      title: "Read Dune",
      description: undefined,
      priority: "low",
      targetDate: undefined,
      progress: { start: 0, end: 100, current: 23 },
    });
  });

  it("validates the numeric progress range", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AddItemDialog open mode="add" lists={lists} onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/^title/i), "Read Dune");
    await user.type(screen.getByLabelText("Start"), "0");
    await user.click(screen.getByRole("button", { name: /add item/i }));
    expect(screen.getByText("Enter both a start and an end value.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("End"), "100");
    await user.type(screen.getByLabelText("Current"), "120");
    await user.click(screen.getByRole("button", { name: /add item/i }));
    expect(screen.getByText("Current value must be between the start and end values.")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Start"));
    await user.type(screen.getByLabelText("Start"), "200");
    await user.clear(screen.getByLabelText("Current"));
    await user.click(screen.getByRole("button", { name: /add item/i }));
    expect(screen.getByText("End value must be greater than the start value.")).toBeInTheDocument();

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("prefills a progress range in edit mode and omits it when the fields are cleared", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const item: BucketItem = {
      id: "item-1",
      listId: "list-1",
      title: "Read Dune",
      priority: "medium",
      completed: false,
      progress: { start: 0, end: 100, current: 23 },
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    render(<AddItemDialog open mode="edit" initialValue={item} lists={lists} onClose={vi.fn()} onSubmit={onSubmit} />);

    expect(screen.getByLabelText("Start")).toHaveValue(0);
    expect(screen.getByLabelText("End")).toHaveValue(100);
    expect(screen.getByLabelText("Current")).toHaveValue(23);

    await user.clear(screen.getByLabelText("Start"));
    await user.clear(screen.getByLabelText("End"));
    await user.clear(screen.getByLabelText("Current"));
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("progress");
  });

  it("validates an optional URL and submits a valid one", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AddItemDialog open mode="add" lists={lists} onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/^title/i), "Read Dune");
    const urlInput = screen.getByLabelText(/^url/i);
    await user.type(urlInput, "example.com/dune");
    await user.click(screen.getByRole("button", { name: /add item/i }));

    expect(screen.getByText("Enter a valid http:// or https:// URL.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(urlInput);
    await user.type(urlInput, "https://example.com/dune?page=2");
    await user.click(screen.getByRole("button", { name: /add item/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      listId: "list-1",
      title: "Read Dune",
      description: undefined,
      url: "https://example.com/dune?page=2",
      priority: "low",
      targetDate: undefined,
    });
  });

  it("prefills a link in edit mode and omits it when cleared", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const item: BucketItem = {
      id: "item-1",
      listId: "list-1",
      title: "Read Dune",
      priority: "medium",
      completed: false,
      url: "https://example.com/dune",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    render(<AddItemDialog open mode="edit" initialValue={item} lists={lists} onClose={vi.fn()} onSubmit={onSubmit} />);

    expect(screen.getByLabelText(/^url/i)).toHaveValue("https://example.com/dune");
    await user.clear(screen.getByLabelText(/^url/i));
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("url");
  });
});
