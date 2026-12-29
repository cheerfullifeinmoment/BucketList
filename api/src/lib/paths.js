const { createHash } = require("node:crypto");

const DEFAULT_CONTAINER = "bucketlist";
const DEFAULT_PREFIX = "prod";

function getContainerName(env = process.env) {
  return (env.BUCKETLIST_STORAGE_CONTAINER || DEFAULT_CONTAINER).trim() || DEFAULT_CONTAINER;
}

function getPrefix(env = process.env) {
  const trimmed = (env.BUCKETLIST_STORAGE_PREFIX || DEFAULT_PREFIX).trim().replace(/^\/+|\/+$/g, "");
  return trimmed || DEFAULT_PREFIX;
}

function getUserBlobName(userId, env = process.env) {
  if (typeof userId !== "string" || !userId) throw new Error("userId is required");
  const hash = createHash("sha256").update(userId).digest("hex");
  return `${getPrefix(env)}/users/${hash}/state.json`;
}

module.exports = { getContainerName, getPrefix, getUserBlobName };
