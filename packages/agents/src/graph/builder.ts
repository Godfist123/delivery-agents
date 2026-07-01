import { HumanMessage } from "@langchain/core/messages";
import { END, START, StateGraph } from "@langchain/langgraph";
import {
  routeAfterConfluence,
  routeAfterInternal,
  routeAfterStandards,
  routeAfterTesting,
  routeFromRouter,
  routerNode,
} from "./router.js";
import { DeliveryStateAnnotation } from "./state.js";
import { confluenceNode } from "../nodes/confluence-agent.js";
import { internalNode } from "../nodes/internal-agent.js";
import { standardsNode } from "../nodes/standards-agent.js";
import { codingNode } from "../nodes/coding-agent.js";
import { testingNode } from "../nodes/testing-agent.js";

export function buildDeliveryGraph() {
  const graph = new StateGraph(DeliveryStateAnnotation)
    .addNode("router", routerNode)
    .addNode("confluence", confluenceNode)
    .addNode("internal", internalNode)
    .addNode("standards", standardsNode)
    .addNode("coding", codingNode)
    .addNode("testing", testingNode)
    .addEdge(START, "router")
    .addConditionalEdges("router", routeFromRouter)
    .addConditionalEdges("confluence", routeAfterConfluence)
    .addConditionalEdges("internal", routeAfterInternal)
    .addConditionalEdges("standards", routeAfterStandards)
    .addEdge("coding", "testing")
    .addConditionalEdges("testing", routeAfterTesting);

  return graph.compile();
}

let cachedGraph: ReturnType<typeof buildDeliveryGraph> | undefined;

export function getDeliveryGraph() {
  if (!cachedGraph) {
    cachedGraph = buildDeliveryGraph();
  }
  return cachedGraph;
}

export async function runDeliveryWorkflow(input: string) {
  const graph = getDeliveryGraph();
  return graph.invoke({
    messages: [new HumanMessage(input)],
  });
}

export function formatWorkflowResponse(state: {
  userIntent: string;
  finalReport: string;
  ticket: { ticketId: string; title: string; acceptanceCriteria: string[] } | null;
  internalContext: Array<{ answer: string; sources: Array<{ title: string; url: string }> }>;
  codingStandards: Array<{ content: string; source: string }>;
  testResults: { passed: number; testsRun: number; failed: number } | null;
  messages: Array<{ content: unknown }>;
}) {
  if (state.finalReport) {
    return state.finalReport;
  }

  if (state.userIntent === "summarize_ticket" && state.ticket) {
    return [
      `# Ticket Summary: ${state.ticket.ticketId}`,
      state.ticket.title,
      "",
      ...state.ticket.acceptanceCriteria.map((item) => `- ${item}`),
    ].join("\n");
  }

  if (state.userIntent === "internal_query" && state.internalContext[0]) {
    const result = state.internalContext[0];
    return [
      result.answer,
      "",
      ...result.sources.map((source) => `- ${source.title}: ${source.url}`),
    ].join("\n");
  }

  if (state.userIntent === "update_standards") {
    return state.codingStandards.map((item) => `- ${item.content}`).join("\n");
  }

  const trace = state.messages
    .map((message) => String(message.content))
    .join("\n");
  return trace || "Workflow completed.";
}
