import { AmazonKnowledgeBaseRetriever } from "@langchain/aws";
import { getEnv } from "@delivery-agents/core";

export function createInternalRetriever(knowledgeBaseId?: string) {
  const env = getEnv();
  const kbId = knowledgeBaseId ?? env.INTERNAL_KB_ID;

  if (!kbId) {
    throw new Error("INTERNAL_KB_ID is required when MOCK_INTERNAL_RAG=false");
  }

  return new AmazonKnowledgeBaseRetriever({
    knowledgeBaseId: kbId,
    topK: env.INTERNAL_KB_TOP_K,
    region: env.AWS_REGION,
  });
}
