import type { InternalResourceResult } from "@delivery-agents/core";

export function buildStubInternalResult(query: string): InternalResourceResult {
  const topic = query.split("\n")[0]?.slice(0, 120) || "general internal policy";

  return {
    answer: `[stub] Retrieved internal guidance related to: ${topic}`,
    sources: [
      {
        title: "Internal Engineering Handbook (stub)",
        url: "https://wiki.example.com/engineering",
        snippet: "Follow TypeScript strict mode and monorepo conventions.",
        score: 0.91,
      },
    ],
    confidence: "medium",
  };
}
