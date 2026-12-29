const { BlobServiceClient } = require("@azure/storage-blob");
const { getContainerName, getUserBlobName } = require("./paths");

function getConnectionString(env = process.env) {
  const value = env.BUCKETLIST_STORAGE_CONNECTION || env.AzureWebJobsStorage;
  if (!value) throw new Error("BUCKETLIST_STORAGE_CONNECTION is not configured");
  return value;
}

function getContainerClient(env = process.env) {
  const service = BlobServiceClient.fromConnectionString(getConnectionString(env));
  return service.getContainerClient(getContainerName(env));
}

function getStateBlobClient(userId, env = process.env) {
  return getContainerClient(env).getBlockBlobClient(getUserBlobName(userId, env));
}

async function streamToString(readableStream) {
  if (!readableStream) return "";
  let text = "";
  for await (const chunk of readableStream) {
    text += Buffer.isBuffer(chunk) ? chunk.toString("utf8") : String(chunk);
  }
  return text;
}

async function readState(userId, env = process.env) {
  const blob = getStateBlobClient(userId, env);
  try {
    const response = await blob.download();
    const body = await streamToString(response.readableStreamBody);
    return {
      state: JSON.parse(body),
      etag: response.etag ?? null,
      updatedAt: response.lastModified ? response.lastModified.toISOString() : null,
    };
  } catch (error) {
    if (error && (error.statusCode === 404 || error.code === "BlobNotFound" || error.code === "ContainerNotFound")) {
      return { state: null, etag: null, updatedAt: null };
    }
    throw error;
  }
}

async function writeState(userId, state, etag, env = process.env) {
  const container = getContainerClient(env);
  // Convenient for local Azurite; in Azure the container should already exist and be private.
  await container.createIfNotExists();
  const blob = container.getBlockBlobClient(getUserBlobName(userId, env));
  const body = JSON.stringify(state);
  const conditions = etag ? { ifMatch: etag } : { ifNoneMatch: "*" };
  const result = await blob.upload(body, Buffer.byteLength(body), {
    blobHTTPHeaders: { blobContentType: "application/json; charset=utf-8" },
    conditions,
  });
  return { etag: result.etag ?? null, updatedAt: new Date().toISOString() };
}

module.exports = { getConnectionString, getContainerClient, getStateBlobClient, readState, writeState };
