import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { BucketListProvider } from "../store/BucketListContext";
import { STORAGE_KEY } from "../store/storage";
import { ThemeToggle } from "./ThemeToggle";

function renderToggle() {
  return render(
    <BucketListProvider>
      <ThemeToggle />
    </BucketListProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("dark");
  delete document.documentElement.dataset.palette;
});

describe("ThemeToggle", () => {
  it("opens the theme menu and applies both palette and appearance choices", async () => {
    const user = userEvent.setup();
    renderToggle();

    const trigger = screen.getByRole("button", { name: /theme:/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Theme" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Terracotta" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Indigo" }));

    expect(document.documentElement.dataset.palette).toBe("indigo");
    expect(screen.getByRole("button", { name: "Indigo" })).toHaveAttribute("aria-pressed", "true");
    expect(trigger).toHaveAccessibleName(/Indigo/i);
    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as { palette?: string };
      expect(saved.palette).toBe("indigo");
    });

    await user.click(screen.getByRole("button", { name: "Dark" }));

    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  });

  it("closes on Escape and outside click", async () => {
    const user = userEvent.setup();
    renderToggle();

    const trigger = screen.getByRole("button", { name: /theme:/i });
    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "Theme" })).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "Theme" })).toBeInTheDocument();
    await user.click(document.body);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
