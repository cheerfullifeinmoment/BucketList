import { describe, expect, it } from "vitest";
import { dictionaries, en, translate, type TranslationKey } from "./translations";

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe("translations", () => {
  it("defines every English key in Chinese and vice versa", () => {
    expect(Object.keys(dictionaries.zh).sort()).toEqual(Object.keys(en).sort());
  });

  it("has no empty strings and keeps the same placeholders in both languages", () => {
    for (const key of Object.keys(en) as TranslationKey[]) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(dictionaries.zh[key].trim().length).toBeGreaterThan(0);
      expect(placeholders(dictionaries.zh[key])).toEqual(placeholders(en[key]));
    }
  });

  it("interpolates parameters and translates plural count labels", () => {
    expect(translate("en", "list.openAria", { title: "豆瓣电影 250" })).toBe('Open list "豆瓣电影 250"');
    expect(translate("zh", "list.openAria", { title: "豆瓣电影 250" })).toBe("打开列表“豆瓣电影 250”");
    expect(translate("zh", "progress.empty")).toBe("还没有条目 — 先创建一个列表吧");
    expect(translate("en", "unit.item.other", { count: 3 })).toBe("3 items");
    expect(translate("en", "unit.item.one", { count: 1 })).toBe("1 item");
    expect(translate("zh", "unit.item.one", { count: 1 })).toBe("1 个条目");
  });

  it("leaves unknown placeholders untouched", () => {
    expect(translate("en", "progress.ringAria", {})).toBe("{percent}% complete");
  });
});
