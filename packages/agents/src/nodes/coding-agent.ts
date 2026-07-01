import { AIMessage } from "@langchain/core/messages";
import type { DeliveryGraphUpdate, DeliveryState } from "../graph/state.js";

export async function codingNode(
  state: DeliveryState,
): Promise<DeliveryGraphUpdate> {
  const ticketId = state.ticket?.ticketId ?? "UNKNOWN";
  const branch = state.repoRef || `feature/${ticketId.toLowerCase()}`;

  const codePlan = {
    branch,
    files: ["packages/agents/src/nodes/example.ts"],
    summary: `[stub] Planned implementation for ${ticketId}`,
  };

  const codeChanges = [
    {
      path: "packages/agents/src/nodes/example.ts",
      diff: [
        "+export function example() {",
        "+  return 'stub implementation';",
        "+}",
      ].join("\n"),
    },
  ];

  return {
    codePlan,
    codeChanges,
    messages: [
      new AIMessage(
        `[coding] planned ${codeChanges.length} file change(s) on branch ${branch} (stub)`,
      ),
    ],
    nextAgent: "testing",
  };
}
