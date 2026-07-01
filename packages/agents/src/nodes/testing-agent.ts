import { AIMessage } from "@langchain/core/messages";
import type { DeliveryGraphUpdate, DeliveryState } from "../graph/state.js";

function buildFinalReport(state: DeliveryState): string {
  const lines = [
    `# Delivery Report`,
    "",
    `**Intent:** ${state.userIntent}`,
  ];

  if (state.ticket) {
    lines.push(
      "",
      `## Ticket: ${state.ticket.ticketId}`,
      state.ticket.title,
      "",
      "### Acceptance Criteria",
      ...state.ticket.acceptanceCriteria.map((item) => `- ${item}`),
    );
  }

  if (state.internalContext.length > 0) {
    lines.push("", "## Internal Context");
    for (const result of state.internalContext) {
      lines.push(result.answer);
      for (const source of result.sources) {
        lines.push(`- ${source.title} (${source.url})`);
      }
    }
  }

  if (state.codingStandards.length > 0) {
    lines.push("", "## Standards Applied");
    for (const standard of state.codingStandards) {
      lines.push(`- ${standard.content}`);
    }
  }

  if (state.codeChanges.length > 0) {
    lines.push("", "## Code Changes (stub)", `Branch: ${state.repoRef}`);
    for (const change of state.codeChanges) {
      lines.push(`- ${change.path}`);
    }
  }

  if (state.testResults) {
    lines.push(
      "",
      "## Test Results",
      `- Run: ${state.testResults.testsRun}`,
      `- Passed: ${state.testResults.passed}`,
      `- Failed: ${state.testResults.failed}`,
    );
    if (state.testResults.coveragePct !== undefined) {
      lines.push(`- Coverage: ${state.testResults.coveragePct}%`);
    }
  }

  return lines.join("\n");
}

export async function testingNode(
  state: DeliveryState,
): Promise<DeliveryGraphUpdate> {
  const isFixLoop = state.testFixIterations > 0;
  const shouldFailOnce = state.userIntent === "implement_ticket" && !isFixLoop;

  const testResults = shouldFailOnce
    ? {
        testsAdded: ["packages/agents/src/nodes/example.test.ts"],
        testsRun: 3,
        passed: 2,
        failed: 1,
        failures: [
          {
            test: "example returns expected value",
            message: "expected 'implementation' but received 'stub implementation'",
            file: "packages/agents/src/nodes/example.test.ts",
          },
        ],
        coveragePct: 72,
      }
    : {
        testsAdded: ["packages/agents/src/nodes/example.test.ts"],
        testsRun: 3,
        passed: 3,
        failed: 0,
        failures: [],
        coveragePct: 85,
      };

  const nextIterations = shouldFailOnce
    ? state.testFixIterations + 1
    : state.testFixIterations;

  const finalReport =
    testResults.failed === 0
      ? buildFinalReport({ ...state, testResults })
      : "";

  return {
    testResults,
    testFixIterations: nextIterations,
    finalReport,
    messages: [
      new AIMessage(
        `[testing] ${testResults.passed}/${testResults.testsRun} passed` +
          (testResults.failed > 0 ? " — requesting coding fix" : ""),
      ),
    ],
    nextAgent: testResults.failed > 0 && nextIterations < 3 ? "coding" : "end",
  };
}
