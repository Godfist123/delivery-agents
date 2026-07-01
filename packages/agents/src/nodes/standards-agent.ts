import { AIMessage } from "@langchain/core/messages";
import type { DeliveryGraphUpdate, DeliveryState } from "../graph/state.js";

export async function standardsNode(
  state: DeliveryState,
): Promise<DeliveryGraphUpdate> {
  const codingStandards = [
    {
      content:
        "Use TypeScript strict mode, pnpm workspaces, and Vitest for tests.",
      source: "standards/coding-standard.md",
    },
    {
      content:
        "Prefer small focused modules. Export explicit types from @delivery-agents/core.",
      source: "standards/coding-standard.md",
    },
  ];

  return {
    codingStandards,
    messages: [
      new AIMessage(
        `[standards] loaded ${codingStandards.length} coding standard chunks (stub)`,
      ),
    ],
    nextAgent:
      state.userIntent === "update_standards"
        ? "end"
        : state.userIntent === "fix_tests"
          ? "testing"
          : "coding",
  };
}
