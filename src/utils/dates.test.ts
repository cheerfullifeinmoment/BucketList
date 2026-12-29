import { describe, expect, it } from "vitest";
import { formatDate } from "./dates";

describe("formatDate", () => {
  it("formats English dates", () => {
    expect(formatDate("2027-04-01", "en")).toBe("Apr 1, 2027");
  });

  it("formats Chinese dates", () => {
    const text = formatDate("2027-04-01", "zh");
    expect(text).toContain("2027");
    expect(text).toContain("4月");
    expect(text).toContain("1日");
  });

  it("returns the original value for unparseable dates", () => {
    expect(formatDate("not-a-date", "en")).toBe("not-a-date");
  });
});
