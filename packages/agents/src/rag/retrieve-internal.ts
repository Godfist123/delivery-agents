import type { InternalResourceResult } from "@delivery-agents/core";
import { getEnv } from "@delivery-agents/core";
import {
  formatSources,
  scoreConfidence,
} from "./format-citations.js";
import { createInternalRetriever } from "./internal-retriever.js";
import { buildStubInternalResult } from "./internal-stub.js";
import { synthesizeInternalAnswer } from "./synthesize-answer.js";

export async function retrieveInternalResources(
  query: string,
): Promise<InternalResourceResult> {
  const env = getEnv();

  if (env.MOCK_INTERNAL_RAG || !env.INTERNAL_KB_ID) {
    return buildStubInternalResult(query);
  }

  const retriever = createInternalRetriever(env.INTERNAL_KB_ID);
  const docs = await retriever.invoke(query);
  const sources = formatSources(docs);
  const answer = await synthesizeInternalAnswer(query, sources, docs);

  return {
    answer,
    sources,
    confidence: scoreConfidence(sources),
  };
}
