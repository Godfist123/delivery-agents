import { AIMessage } from "@langchain/core/messages";
import type { DeliveryGraphUpdate, DeliveryState } from "../graph/state.js";

export async function internalNode(
  state: DeliveryState,
): Promise<DeliveryGraphUpdate> {
  const topic = state.ticket?.title ?? "general internal policy";

  const internalContext = [
    {
      answer: `[stub] Retrieved internal guidance related to: ${topic}`,
      sources: [
        {
          title: "Internal Engineering Handbook (stub)",
          url: "https://wiki.example.com/engineering",
          snippet: "Follow TypeScript strict mode and monorepo conventions.",
          score: 0.91,
        },
      ],
      confidence: "medium" as const,
    },
  ];

  return {
    internalContext,
    messages: [
      new AIMessage(
        `[internal] retrieved ${internalContext[0]?.sources.length ?? 0} internal sources`,
      ),
    ],
    nextAgent: state.userIntent === "internal_query" ? "end" : "standards",
  };
}
