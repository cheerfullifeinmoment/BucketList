import { describe, expect, it } from "vitest";
import { formatItemUrl, isValidHttpUrl, normalizeHttpUrl } from "./url";

describe("item URLs", () => {
  it("normalizes only http and https URLs", () => {
    expect(normalizeHttpUrl("  https://example.com/Read?a=1#top  ")).toBe("https://example.com/Read?a=1#top");
    expect(normalizeHttpUrl("http://localhost:5173/list")).toBe("http://localhost:5173/list");
    expect(normalizeHttpUrl("javascript:alert(1)")).toBeUndefined();
    expect(normalizeHttpUrl("data:text/html,hello")).toBeUndefined();
    expect(normalizeHttpUrl("ftp://example.com/file")).toBeUndefined();
    expect(normalizeHttpUrl("not a url")).toBeUndefined();
    expect(normalizeHttpUrl("example.com")).toBeUndefined();
    expect(normalizeHttpUrl("")).toBeUndefined();
  });

  it("validates URLs and formats a readable link label", () => {
    expect(isValidHttpUrl("https://example.com")).toBe(true);
    expect(isValidHttpUrl("example.com")).toBe(false);
    expect(formatItemUrl("https://example.com/")).toBe("https://example.com");
    expect(formatItemUrl("https://example.com/read?page=2#notes")).toBe("https://example.com/read?page=2#notes");
  });
});
