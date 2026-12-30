// @vitest-environment node
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { parsePrincipal, isOwner, getPrincipal } = require("../src/lib/auth.js");
const { validateState } = require("../src/lib/validate.js");
const { getUserBlobName, getContainerName, getPrefix } = require("../src/lib/paths.js");

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64");

const validState = {
  version: 4,
  theme: "light",
  palette: "terracotta",
  language: "en",
  lists: [
    {
      id: "list-1",
      title: "Reading",
      cover: "aurora",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  items: [
    {
      id: "item-1",
      listId: "list-1",
      title: "Dune",
      url: "https://example.com/dune",
      priority: "medium",
      completed: false,
      progress: { start: 0, end: 100, current: 23 },
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
};

describe("auth helpers", () => {
  it("parses the base64 SWA client principal header", () => {
    const principal = parsePrincipal(
      encode({
        identityProvider: "aad",
        userId: "user-1",
        userDetails: "owner@example.com",
        userRoles: ["anonymous", "authenticated", "owner"],
      }),
    );
    expect(principal).toMatchObject({
      identityProvider: "aad",
      userId: "user-1",
      userDetails: "owner@example.com",
      userRoles: ["anonymous", "authenticated", "owner"],
    });
  });

  it("returns null for missing or malformed header values", () => {
    expect(parsePrincipal(undefined)).toBeNull();
    expect(parsePrincipal("")).toBeNull();
    expect(parsePrincipal("not-base64-json")).toBeNull();
  });

  it("requires the owner role", () => {
    expect(isOwner({ userRoles: ["authenticated", "owner"] })).toBe(true);
    expect(isOwner({ userRoles: ["authenticated"] })).toBe(false);
    expect(isOwner(null)).toBe(false);
  });

  it("reads the principal from the request header", () => {
    const request = {
      headers: {
        get: (name) =>
          name === "x-ms-client-principal"
            ? encode({ userId: "abc", userDetails: "me@example.com", userRoles: ["owner"] })
            : undefined,
      },
    };
    expect(getPrincipal(request, {})).toMatchObject({ userId: "abc", userRoles: ["owner"] });
  });

  it("allows the dev bypass only outside Azure", () => {
    const request = { headers: { get: () => undefined } };
    const bypass = { BUCKETLIST_DEV_AUTH_BYPASS: "true" };
    expect(isOwner(getPrincipal(request, bypass))).toBe(true);
    expect(getPrincipal(request, { ...bypass, WEBSITE_INSTANCE_ID: "azure-instance" })).toBeNull();
    expect(getPrincipal(request, { ...bypass, WEBSITE_SITE_NAME: "bucketlist-api" })).toBeNull();
    expect(getPrincipal(request, { ...bypass, AZURE_FUNCTIONS_ENVIRONMENT: "Production" })).toBeNull();
    expect(getPrincipal(request, {})).toBeNull();
  });
});

describe("validateState", () => {
  it("accepts a valid v4 state with a progress range", () => {
    expect(validateState(validState)).toBe(true);
  });

  it("accepts the expanded built-in cover set", () => {
    for (const cover of ["desert", "alpine", "city", "meadow", "lighthouse", "library"]) {
      expect(validateState({ ...validState, lists: [{ ...validState.lists[0], cover }] })).toBe(true);
    }
  });

  it("accepts legacy v4 states without a palette", () => {
    const { palette: _palette, ...legacyState } = validState;
    expect(validateState(legacyState)).toBe(true);
  });

  it("rejects wrong versions, malformed lists/items and orphan items", () => {
    expect(validateState({ ...validState, version: 3 })).toBe(false);
    expect(validateState({ ...validState, lists: "nope" })).toBe(false);
    expect(validateState({ ...validState, theme: "neon" })).toBe(false);
    expect(validateState({ ...validState, palette: "neon" })).toBe(false);
    expect(validateState({ ...validState, language: "fr" })).toBe(false);
    expect(validateState({ ...validState, lists: [{ id: "broken" }] })).toBe(false);
    expect(
      validateState({
        ...validState,
        items: [{ ...validState.items[0], listId: "missing" }],
      }),
    ).toBe(false);
    expect(
      validateState({
        ...validState,
        items: [validState.items[0], { ...validState.items[0] }],
      }),
    ).toBe(false);
    expect(validateState({ ...validState, items: [{ ...validState.items[0], priority: "urgent" }] })).toBe(false);
    expect(validateState({ ...validState, items: [{ ...validState.items[0], url: "javascript:alert(1)" }] })).toBe(
      false,
    );
    expect(validateState({ ...validState, items: [{ ...validState.items[0], url: "example.com" }] })).toBe(false);
    expect(validateState({ ...validState, items: [{ ...validState.items[0], url: "ftp://example.com" }] })).toBe(false);
  });

  it("rejects invalid progress ranges", () => {
    const withProgress = (progress) => ({
      ...validState,
      items: [{ ...validState.items[0], progress }],
    });
    expect(validateState(withProgress({ start: 100, end: 100, current: 100 }))).toBe(false);
    expect(validateState(withProgress({ start: 0, end: 100, current: 101 }))).toBe(false);
    expect(validateState(withProgress({ start: 0, end: 100, current: "23" }))).toBe(false);
    expect(validateState(withProgress({ start: 0 }))).toBe(false);
    expect(validateState(withProgress(undefined))).toBe(true);
  });
});

describe("blob paths", () => {
  it("hashes the user id and honours container / prefix settings", () => {
    const env = { BUCKETLIST_STORAGE_CONTAINER: "my-container", BUCKETLIST_STORAGE_PREFIX: "/dev/" };
    const blobName = getUserBlobName("user@example.com", env);
    expect(getContainerName(env)).toBe("my-container");
    expect(getPrefix(env)).toBe("dev");
    expect(blobName).toMatch(/^dev\/users\/[a-f0-9]{64}\/state\.json$/);
    expect(blobName).not.toContain("user@example.com");
    expect(() => getUserBlobName("", env)).toThrow();
  });
});
