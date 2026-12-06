import { QdrantVectorStore } from "@langchain/qdrant";
import { env } from "../env";
import { embeddings } from "./model";

// Synchronous vector store instance
export const vectorStore = new QdrantVectorStore(embeddings, {
  url: env.QDRANT_URL,
  collectionName: "zuri-rag",
});

let vectorStoreReadyPromise: Promise<void> | null = null;

// Setup vector store collection
export const setupVectorStore = async () => {
  await vectorStore.ensureCollection();
  try {
    await vectorStore.client.createPayloadIndex("zuri-rag", {
      field_name: "metadata.conversationId",
      field_schema: "keyword",
    });
  } catch {
    // Ignore if payload index already exists
  }
};

// Ensure collection and payload index exist once per process
export const ensureVectorStoreReady = async () => {
  if (!vectorStoreReadyPromise) {
    vectorStoreReadyPromise = setupVectorStore().catch((err) => {
      vectorStoreReadyPromise = null;
      throw err;
    });
  }
  return vectorStoreReadyPromise;
};
