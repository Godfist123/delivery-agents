import { AIMessage } from "@langchain/core/messages";
import { getEnv, type UserIntent } from "@delivery-agents/core";
import { END } from "@langchain/langgraph";
import { invokeBedrock } from "../llm/bedrock.js";
import {
  classifyIntent,
  classifyIntentByKeywords,
  extractBranchRef,
  extractTicketId,
} from "./intent.js";
import type { DeliveryGraphUpdate, DeliveryState } from "./state.js";

const ROUTER_SYSTEM_PROMPT = `You classify software delivery requests into exactly one intent label.
Respond with only one label and nothing else.

Labels:
- implement_ticket
- update_standards
- internal_query
- summarize_ticket
- fix_tests
- unknown`;

function normalizeIntent(raw: string): UserIntent {
  const cleaned = raw.trim().toLowerCase();
  const allowed: UserIntent[] = [
    "implement_ticket",
    "update_standards",
    "internal_query",
    "summarize_ticket",
    "fix_tests",
    "unknown",
  ];
  return allowed.find((intent) => cleaned.includes(intent)) ?? "unknown";
}

async function resolveIntent(input: string): Promise<UserIntent> {
  const env = getEnv();
  if (env.MOCK_BEDROCK) {
    return classifyIntentByKeywords(input);
  }

  try {
    const bedrockIntent = normalizeIntent(
      await invokeBedrock(
        ROUTER_SYSTEM_PROMPT,
        input,
        env.BEDROCK_ROUTER_MODEL_ID,
      ),
    );
    if (bedrockIntent !== "unknown") {
      return bedrockIntent;
    }
  } catch {
    // Fall back to keyword routing when Bedrock is unavailable.
  }

  return classifyIntent(input);
}

export async function routerNode(
  state: DeliveryState,
): Promise<DeliveryGraphUpdate> {
  const lastMessage = state.messages.at(-1);
  const input =
    typeof lastMessage?.content === "string"
      ? lastMessage.content
      : JSON.stringify(lastMessage?.content ?? "");

  const userIntent = await resolveIntent(input);
  const ticketId = extractTicketId(input);

  return {
    userIntent,
    repoRef: extractBranchRef(input),
    ticket: ticketId
      ? {
          ticketId,
          title: "",
          description: "",
          acceptanceCriteria: [],
          linkedPages: [],
          rawUrl: "",
        }
      : state.ticket,
    messages: [
      new AIMessage(
        `[router] intent=${userIntent}${ticketId ? ` ticket=${ticketId}` : ""}`,
      ),
    ],
    nextAgent:
      userIntent === "unknown"
        ? "end"
        : userIntent === "internal_query"
          ? "internal"
          : userIntent === "update_standards" || userIntent === "fix_tests"
            ? "standards"
            : "confluence",
  };
}

export function routeFromRouter(state: DeliveryState): string {
  switch (state.userIntent) {
    case "implement_ticket":
    case "summarize_ticket":
      return "confluence";
    case "internal_query":
      return "internal";
    case "update_standards":
    case "fix_tests":
      return "standards";
    default:
      return END;
  }
}

export function routeAfterConfluence(state: DeliveryState): string {
  if (state.userIntent === "implement_ticket") {
    return "internal";
  }
  return END;
}

export function routeAfterInternal(state: DeliveryState): string {
  if (state.userIntent === "implement_ticket") {
    return "standards";
  }
  return END;
}

export function routeAfterStandards(state: DeliveryState): string {
  if (state.userIntent === "implement_ticket") {
    return "coding";
  }
  if (state.userIntent === "fix_tests") {
    return "testing";
  }
  return END;
}

export function routeAfterTesting(state: DeliveryState): string {
  const failed = (state.testResults?.failed ?? 0) > 0;
  if (failed && state.testFixIterations < 3) {
    return "coding";
  }
  return END;
}
