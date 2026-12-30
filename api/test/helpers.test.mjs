// @vitest-environment node
import { createRequire } from "node:module";
import { Readable } from "node:stream";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { parsePrincipal, isOwner, getPrincipal } = require("../src/lib/auth.js");
const { validateState } = require("../src/lib/validate.js");
const { getBackupBlobName, getUserBlobName, getContainerName, getPrefix } = require("../src/lib/paths.js");
const { writeState } = require("../src/lib/store.js");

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
    expect(getBackupBlobName("user@example.com", "2026-12-30T14-22-31-123Z-abcd1234", env)).toMatch(
      /^dev\/backups\/users\/[a-f0-9]{64}\/state-2026-12-30T14-22-31-123Z-abcd1234\.json$/,
    );
    expect(blobName).not.toContain("user@example.com");
    expect(() => getUserBlobName("", env)).toThrow();
  });
});

function createFakeContainer(initialBlobs = {}) {
  const blobs = new Map();
  let revision = 100;
  const uploads = [];

  for (const [name, value] of Object.entries(initialBlobs)) {
    blobs.set(name, {
      body: JSON.stringify(value.state),
      etag: value.etag,
      lastModified: new Date("2026-12-30T10:00:00.000Z"),
    });
  }

  return {
    blobs,
    uploads,
    async createIfNotExists() {},
    getBlockBlobClient(name) {
      return {
        async download() {
          const entry = blobs.get(name);
          if (!entry) {
            const error = new Error("BlobNotFound");
            error.statusCode = 404;
            error.code = "BlobNotFound";
            throw error;
          }
          return {
            etag: entry.etag,
            lastModified: entry.lastModified,
            readableStreamBody: Readable.from([Buffer.from(entry.body, "utf8")]),
          };
        },
        async upload(body, _length, options = {}) {
          const existing = blobs.get(name);
          if (options.conditions?.ifNoneMatch === "*" && existing) {
            const error = new Error("BlobAlreadyExists");
            error.statusCode = 409;
            error.code = "BlobAlreadyExists";
            throw error;
          }
          if (options.conditions?.ifMatch && (!existing || existing.etag !== options.conditions.ifMatch)) {
            const error = new Error("ConditionNotMet");
            error.statusCode = 412;
            error.code = "ConditionNotMet";
            throw error;
          }
          const etag = `"e${++revision}"`;
          blobs.set(name, {
            body: typeof body === "string" ? body : Buffer.from(body).toString("utf8"),
            etag,
            lastModified: new Date("2026-12-30T12:00:00.000Z"),
          });
          uploads.push({ name, etag });
          return { etag };
        },
      };
    },
  };
}

describe("state backups", () => {
  const env = { BUCKETLIST_STORAGE_PREFIX: "test" };
  const userId = "owner-1";
  const stateName = getUserBlobName(userId, env);
  const updatedState = { ...validState, theme: "dark" };

  it("does not create a backup for a brand-new state", async () => {
    const container = createFakeContainer();

    const result = await writeState(userId, validState, null, env, container);

    expect(result.etag).toBeTruthy();
    expect(result.backupName).toBeNull();
    expect(container.uploads.map((upload) => upload.name)).toEqual([stateName]);
  });

  it("copies the previous state into a dated backup before overwriting it", async () => {
    const container = createFakeContainer({ [stateName]: { state: validState, etag: '"v1"' } });

    const result = await writeState(userId, updatedState, '"v1"', env, container);

    expect(result.backupName).toMatch(
      /^test\/backups\/users\/[a-f0-9]{64}\/state-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-[a-f0-9]{8}\.json$/,
    );
    expect(JSON.parse(container.blobs.get(result.backupName).body)).toEqual(validState);
    expect(JSON.parse(container.blobs.get(stateName).body)).toEqual(updatedState);
    expect(container.uploads.map((upload) => upload.name)).toEqual([result.backupName, stateName]);
  });

  it("skips backup and overwrite when the content is unchanged", async () => {
    const container = createFakeContainer({ [stateName]: { state: validState, etag: '"v1"' } });

    const result = await writeState(userId, { ...validState }, '"v1"', env, container);

    expect(result.etag).toBe('"v1"');
    expect(result.backupName).toBeNull();
    expect(container.uploads).toEqual([]);
  });

  it("does not back up or overwrite when the ETag is stale", async () => {
    const container = createFakeContainer({ [stateName]: { state: validState, etag: '"v1"' } });

    await expect(writeState(userId, updatedState, '"v0"', env, container)).rejects.toMatchObject({
      code: "ConditionNotMet",
      statusCode: 412,
    });
    expect(container.uploads).toEqual([]);
  });

  it("does not back up when the client thinks a state should be created but one already exists", async () => {
    const container = createFakeContainer({ [stateName]: { state: validState, etag: '"v1"' } });

    await expect(writeState(userId, updatedState, null, env, container)).rejects.toMatchObject({
      code: "BlobAlreadyExists",
      statusCode: 409,
    });
    expect(container.uploads).toEqual([]);
  });
});
