import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { describe, expect, it } from "vitest";
import type { DeliveryState } from "../graph/state.js";
import { buildInternalQuery, getLastHumanMessageText } from "../build-query.js";

function stateWithMessages(
  messages: DeliveryState["messages"],
  overrides: Partial<DeliveryState> = {},
): DeliveryState {
  return {
    messages,
    userIntent: "internal_query",
    ticket: null,
    internalContext: [],
    codingStandards: [],
    repoRef: "",
    codePlan: null,
    codeChanges: [],
    testResults: null,
    testFixIterations: 0,
    finalReport: "",
    nextAgent: "internal",
    ...overrides,
  };
}

describe("getLastHumanMessageText", () => {
  it("returns the latest human message after router ai trace", () => {
    const state = stateWithMessages([
      new HumanMessage("What is our deployment policy for payment services?"),
      new AIMessage("[router] intent=internal_query"),
    ]);

    expect(getLastHumanMessageText(state)).toBe(
      "What is our deployment policy for payment services?",
    );
  });
});

describe("buildInternalQuery", () => {
  it("uses the human message for internal_query even when router ran first", () => {
    const state = stateWithMessages([
      new HumanMessage("What is our deployment policy for payment services?"),
      new AIMessage("[router] intent=internal_query"),
    ]);

    expect(buildInternalQuery(state)).toBe(
      "What is our deployment policy for payment services?",
    );
  });

  it("builds a ticket-based query for implement_ticket", () => {
    const state = stateWithMessages([], {
      userIntent: "implement_ticket",
      ticket: {
        ticketId: "PROJ-456",
        title: "Add payment webhook handler",
        description: "Implement webhook endpoint for payment.succeeded events.",
        acceptanceCriteria: ["POST /webhooks/payment returns 200"],
        linkedPages: [],
        rawUrl: "",
      },
    });

    expect(buildInternalQuery(state)).toContain("Add payment webhook handler");
    expect(buildInternalQuery(state)).toContain(
      "POST /webhooks/payment returns 200",
    );
  });
});
