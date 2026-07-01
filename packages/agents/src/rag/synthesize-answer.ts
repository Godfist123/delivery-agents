import type { Document } from "@langchain/core/documents";
import type { InternalResourceSource } from "@delivery-agents/core";
import { getEnv } from "@delivery-agents/core";
import { invokeBedrock } from "../llm/bedrock.js";
import { buildRetrievalOnlyAnswer } from "./format-citations.js";

const SYNTHESIS_SYSTEM_PROMPT = `You answer questions using ONLY the provided internal documentation context.
Cite source titles when stating facts. If the context is insufficient, say so clearly.
Do not invent policies, procedures, or URLs.`;

function buildContextBlock(
  sources: InternalResourceSource[],
  docs: Document[],
): string {
  return docs
    .map((doc, index) => {
      const source = sources[index];
      const label = source
        ? `Source: ${source.title}${source.url ? ` (${source.url})` : ""}`
        : `Source ${index + 1}`;
      return `${label}\n${doc.pageContent}`;
    })
    .join("\n\n---\n\n");
}

export async function synthesizeInternalAnswer(
  query: string,
  sources: InternalResourceSource[],
  docs: Document[],
): Promise<string> {
  if (docs.length === 0) {
    return "No relevant internal documentation was found for this query.";
  }

  const env = getEnv();
  if (env.MOCK_BEDROCK) {
    return buildRetrievalOnlyAnswer(sources, docs);
  }

  const context = buildContextBlock(sources, docs);
  const userPrompt = `Question:\n${query}\n\nInternal documentation:\n${context}`;

  return invokeBedrock(SYNTHESIS_SYSTEM_PROMPT, userPrompt);
}
