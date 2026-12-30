/** Return a canonical http(s) URL, or undefined for empty and unsafe input. */
export function normalizeHttpUrl(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
    if (!parsed.hostname) return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function isValidHttpUrl(value: unknown): value is string {
  return typeof value === "string" && normalizeHttpUrl(value) !== undefined;
}

/** A readable full URL without a redundant trailing slash on the root path. */
export function formatItemUrl(value: string): string {
  const normalized = normalizeHttpUrl(value);
  if (!normalized) return "";
  const parsed = new URL(normalized);
  const suffix =
    parsed.pathname === "/" && !parsed.search && !parsed.hash ? "" : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  return `${parsed.protocol}//${parsed.host}${suffix}`;
}
