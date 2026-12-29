import { afterEach, describe, expect, it } from "vitest";
import { detectLanguage } from "./detectLanguage";

const originalLanguages = Object.getOwnPropertyDescriptor(navigator, "languages");
const originalLanguage = Object.getOwnPropertyDescriptor(navigator, "language");

function setLanguages(value: string[]) {
  Object.defineProperty(navigator, "languages", { configurable: true, value });
}

afterEach(() => {
  if (originalLanguages) Object.defineProperty(navigator, "languages", originalLanguages);
  else Reflect.deleteProperty(navigator, "languages");
  if (originalLanguage) Object.defineProperty(navigator, "language", originalLanguage);
  else Reflect.deleteProperty(navigator, "language");
});

describe("detectLanguage", () => {
  it("returns Chinese for zh browser locales", () => {
    setLanguages(["zh-CN", "zh", "en"]);
    expect(detectLanguage()).toBe("zh");
  });

  it("returns Chinese for other zh variants", () => {
    setLanguages(["zh-TW"]);
    expect(detectLanguage()).toBe("zh");
  });

  it("returns English for non-Chinese locales", () => {
    setLanguages(["en-US", "en"]);
    expect(detectLanguage()).toBe("en");
  });
});
