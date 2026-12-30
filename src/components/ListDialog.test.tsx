import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { GoalList } from "../types";
import { ListDialog } from "./ListDialog";

describe("ListDialog", () => {
  it("requires a list name", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ListDialog open mode="add" onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /create list/i }));

    expect(screen.getByText("List name is required.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits the trimmed name, description and selected cover", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ListDialog open mode="add" onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/list name/i), "  豆瓣电影 250  ");
    await user.type(screen.getByLabelText(/description/i), "  Classics to watch  ");
    await user.click(screen.getByRole("radio", { name: /cosmos/i }));
    await user.click(screen.getByRole("button", { name: /create list/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "豆瓣电影 250",
      description: "Classics to watch",
      cover: "cosmos",
    });
  });

  it("prefills an existing list in edit mode and saves changes", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const list: GoalList = {
      id: "list-1",
      title: "Travel",
      cover: "lagoon",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    render(<ListDialog open mode="edit" initialValue={list} onClose={vi.fn()} onSubmit={onSubmit} />);

    expect(screen.getByLabelText(/list name/i)).toHaveValue("Travel");
    expect(screen.getByRole("radio", { name: /lagoon/i })).toHaveAttribute("aria-checked", "true");

    await user.clear(screen.getByLabelText(/list name/i));
    await user.type(screen.getByLabelText(/list name/i), "Places to visit");
    await user.click(screen.getByRole("radio", { name: /forest/i }));
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "Places to visit",
      description: undefined,
      cover: "forest",
    });
  });

  it("offers the expanded cover set and selects one of the new covers", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ListDialog open mode="add" onClose={vi.fn()} onSubmit={onSubmit} />);

    expect(screen.getAllByRole("radio")).toHaveLength(12);
    await user.type(screen.getByLabelText(/list name/i), "Reading");
    await user.click(screen.getByRole("radio", { name: /library/i }));
    await user.click(screen.getByRole("button", { name: /create list/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "Reading",
      description: undefined,
      cover: "library",
    });
  });

  it("closes on Escape", () => {
    const onClose = vi.fn();
    render(<ListDialog open mode="add" onClose={onClose} onSubmit={vi.fn()} />);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledOnce();
  });
});
