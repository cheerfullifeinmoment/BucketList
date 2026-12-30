import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("dark");
  document.documentElement.lang = "en";
  document.title = "BucketList";
});

describe("App list workflow", () => {
  it("creates a list, adds items inside it and shows the derived progress on the overview", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole("heading", { name: /your lists/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /create your first list/i }));

    const listDialog = screen.getByRole("dialog");
    await user.type(within(listDialog).getByLabelText(/list name/i), "豆瓣电影 250");
    await user.click(within(listDialog).getByRole("radio", { name: /cosmos/i }));
    await user.click(within(listDialog).getByRole("button", { name: /create list/i }));

    const openButton = await screen.findByRole("button", { name: /open list "豆瓣电影 250"/i });
    const overviewProgress = screen.getByRole("progressbar", { name: /"豆瓣电影 250" progress/i });
    expect(overviewProgress).toHaveAttribute("aria-valuenow", "0");
    const card = openButton.closest("article");
    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByText("0%")).toBeInTheDocument();
    expect(within(card as HTMLElement).getByText("No items yet")).toBeInTheDocument();

    await user.click(openButton);
    expect(screen.getByRole("heading", { level: 1, name: "豆瓣电影 250" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add your first item/i }));
    let itemDialog = screen.getByRole("dialog");
    await user.type(within(itemDialog).getByLabelText(/^title/i), "肖申克的救赎");
    await user.type(within(itemDialog).getByLabelText(/^url/i), "https://example.com/shawshank");
    await user.click(within(itemDialog).getByRole("button", { name: /^add item$/i }));
    expect(await screen.findByRole("heading", { name: "肖申克的救赎" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "https://example.com/shawshank" })).toHaveAttribute(
      "href",
      "https://example.com/shawshank",
    );

    await user.click(screen.getByRole("button", { name: /^add item$/i }));
    itemDialog = screen.getByRole("dialog");
    await user.type(within(itemDialog).getByLabelText(/^title/i), "霸王别姬");
    await user.click(within(itemDialog).getByRole("button", { name: /^add item$/i }));
    expect(await screen.findByRole("heading", { name: "霸王别姬" })).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: /mark "霸王别姬" as complete/i }));
    expect(screen.getByText("1 of 2 items done")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /all lists/i }));

    const progress = await screen.findByRole("progressbar", { name: /"豆瓣电影 250" progress/i });
    expect(progress).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByText("1 of 2 done")).toBeInTheDocument();
    expect(screen.getByText("2 items")).toBeInTheDocument();
    expect(screen.getByText("1 of 2 items done · 1 list")).toBeInTheDocument();
  });
});

describe("App language switching", () => {
  it("switches all UI copy between English and Chinese and syncs <html lang>", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole("heading", { name: /your lists/i })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");

    await user.click(screen.getByRole("button", { name: "Switch language to Chinese" }));

    expect(await screen.findByRole("heading", { name: "我的列表" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /创建第一个列表/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "切换为英文" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("zh-CN");
    expect(document.title).toBe("愿望清单");
    expect(screen.getByText("愿望清单", { selector: "span" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "创建第一个列表" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("列表名称")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "创建列表" })).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "取消" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "切换为英文" }));
    expect(await screen.findByRole("heading", { name: /your lists/i })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe("BucketList");
    expect(screen.getByText("BucketList", { selector: "span" })).toBeInTheDocument();
  });
});

describe("App numeric progress", () => {
  it("tracks partial item progress on the item, list and overview", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /create your first list/i }));
    let dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText(/list name/i), "Reading");
    await user.click(within(dialog).getByRole("button", { name: /create list/i }));

    await user.click(await screen.findByRole("button", { name: /open list "Reading"/i }));
    await user.click(screen.getByRole("button", { name: /add your first item/i }));
    dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText(/^title/i), "Dune");
    await user.type(within(dialog).getByLabelText("Start"), "0");
    await user.type(within(dialog).getByLabelText("End"), "100");
    await user.type(within(dialog).getByLabelText("Current"), "23");
    await user.click(within(dialog).getByRole("button", { name: /^add item$/i }));

    const itemBar = await screen.findByRole("progressbar", { name: /"Dune" progress: 23%/i });
    expect(itemBar).toHaveAttribute("aria-valuenow", "23");
    expect(screen.getByText("23 / 100")).toBeInTheDocument();
    expect(screen.getByText("0 of 1 item done")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: /"Reading" progress/i })).toHaveAttribute("aria-valuenow", "23");

    await user.click(screen.getByRole("button", { name: /all lists/i }));
    const listBar = await screen.findByRole("progressbar", { name: /"Reading" progress/i });
    expect(listBar).toHaveAttribute("aria-valuenow", "23");
    expect(screen.getByText("0 of 1 done")).toBeInTheDocument();
    expect(screen.getByText("0 of 1 item done · 1 list")).toBeInTheDocument();
  });
});
