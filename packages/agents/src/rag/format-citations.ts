import type { Document } from "@langchain/core/documents";
import type {
  InternalResourceResult,
  InternalResourceSource,
} from "@delivery-agents/core";

function titleFromMetadata(
  metadata: Record<string, unknown>,
  sourceUrl: string,
): string {
  const title =
    metadata.title ??
    metadata["x-amz-bedrock-kb-title"] ??
    metadata["x-amz-bedrock-kb-source-uri"];

  if (typeof title === "string" && title.length > 0) {
    return title;
  }

  if (sourceUrl) {
    const segment = sourceUrl.split("/").filter(Boolean).at(-1);
    if (segment) {
      return decodeURIComponent(segment);
    }
  }

  return "Internal document";
}

export function formatSources(docs: Document[]): InternalResourceSource[] {
  return docs.map((doc) => {
    const metadata = doc.metadata as Record<string, unknown>;
    const sourceUrl =
      typeof metadata.source === "string" ? metadata.source : "";
    const score =
      typeof metadata.score === "number" ? metadata.score : 0;

    return {
      title: titleFromMetadata(metadata, sourceUrl),
      url: sourceUrl,
      snippet: doc.pageContent.slice(0, 300),
      score,
    };
  });
}

export function scoreConfidence(
  sources: InternalResourceSource[],
): InternalResourceResult["confidence"] {
  if (sources.length === 0) {
    return "low";
  }

  const topScore = Math.max(...sources.map((source) => source.score));

  if (topScore >= 0.7) {
    return "high";
  }
  if (topScore >= 0.4 || sources.length >= 2) {
    return "medium";
  }
  return "low";
}

export function buildRetrievalOnlyAnswer(
  sources: InternalResourceSource[],
  docs: Document[],
): string {
  if (docs.length === 0) {
    return "No relevant internal documentation was found for this query.";
  }

  return docs
    .map((doc, index) => {
      const source = sources[index];
      const heading = source ? `[${source.title}]` : `[Source ${index + 1}]`;
      return `${heading}\n${doc.pageContent}`;
    })
    .join("\n\n---\n\n");
}
