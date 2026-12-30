const PRIORITIES = new Set(["low", "medium", "high"]);
const THEMES = new Set(["light", "dark", "system"]);
const PALETTES = new Set(["terracotta", "indigo", "plum", "pine"]);
const LANGUAGES = new Set(["en", "zh"]);
const COVERS = new Set([
  "aurora",
  "sunrise",
  "lagoon",
  "forest",
  "blossom",
  "cosmos",
  "desert",
  "alpine",
  "city",
  "meadow",
  "lighthouse",
  "library",
]);

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidProgress(progress) {
  if (progress === undefined || progress === null) return true;
  if (!isRecord(progress)) return false;
  const { start, end, current } = progress;
  if (!isFiniteNumber(start) || !isFiniteNumber(end) || end <= start) return false;
  if (current !== undefined && current !== null) {
    if (!isFiniteNumber(current) || current < start || current > end) return false;
  }
  return true;
}

function isValidHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/** Mirrors the client's PersistedState v4 shape; rejects malformed sync payloads. */
function validateState(state) {
  if (!isRecord(state)) return false;
  if (state.version !== 4) return false;
  if (!Array.isArray(state.lists) || !Array.isArray(state.items)) return false;
  if (typeof state.theme !== "string" || !THEMES.has(state.theme)) return false;
  // Palette is optional so states written by older clients remain syncable.
  if (state.palette !== undefined && (typeof state.palette !== "string" || !PALETTES.has(state.palette))) return false;
  if (typeof state.language !== "string" || !LANGUAGES.has(state.language)) return false;

  const listIds = new Set();
  for (const list of state.lists) {
    if (!isRecord(list)) return false;
    if (typeof list.id !== "string" || !list.id || listIds.has(list.id)) return false;
    if (typeof list.title !== "string" || !list.title.trim()) return false;
    if (typeof list.cover !== "string" || !COVERS.has(list.cover)) return false;
    if (typeof list.createdAt !== "string" || typeof list.updatedAt !== "string") return false;
    if (list.description !== undefined && typeof list.description !== "string") return false;
    listIds.add(list.id);
  }

  const itemIds = new Set();
  for (const item of state.items) {
    if (!isRecord(item)) return false;
    if (typeof item.id !== "string" || !item.id || itemIds.has(item.id)) return false;
    if (typeof item.listId !== "string" || !listIds.has(item.listId)) return false;
    if (typeof item.title !== "string" || !item.title.trim()) return false;
    if (typeof item.priority !== "string" || !PRIORITIES.has(item.priority)) return false;
    if (typeof item.completed !== "boolean") return false;
    if (typeof item.createdAt !== "string" || typeof item.updatedAt !== "string") return false;
    for (const key of ["description", "completedAt", "targetDate"]) {
      if (item[key] !== undefined && typeof item[key] !== "string") return false;
    }
    if (item.url !== undefined && !isValidHttpUrl(item.url)) return false;
    if (!isValidProgress(item.progress)) return false;
    itemIds.add(item.id);
  }

  return true;
}

module.exports = { validateState };
