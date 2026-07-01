import { AIMessage } from "@langchain/core/messages";
import { getEnv } from "@delivery-agents/core";
import { fetchTicketFromConfluence } from "@delivery-agents/mcp-confluence";
import type { DeliveryGraphUpdate, DeliveryState } from "../graph/state.js";
import { buildStubTicket } from "./confluence-stub.js";

export async function confluenceNode(
  state: DeliveryState,
): Promise<DeliveryGraphUpdate> {
  const ticketId = state.ticket?.ticketId ?? "UNKNOWN";
  const env = getEnv();

  if (env.MOCK_CONFLUENCE) {
    const ticket = buildStubTicket(ticketId);
    return {
      ticket,
      messages: [
        new AIMessage(
          `[confluence] loaded ticket ${ticket.ticketId} with ${ticket.acceptanceCriteria.length} acceptance criteria (mock)`,
        ),
      ],
      nextAgent: state.userIntent === "summarize_ticket" ? "end" : "internal",
    };
  }

  const parsed = await fetchTicketFromConfluence(ticketId, {
    spaceKey: env.CONFLUENCE_SPACE_KEY,
  });

  return {
    ticket: parsed.ticket,
    messages: [
      new AIMessage(
        `[confluence] loaded ticket ${parsed.ticket.ticketId} with ${parsed.ticket.acceptanceCriteria.length} acceptance criteria (${parsed.parseMethod})`,
      ),
    ],
    nextAgent: state.userIntent === "summarize_ticket" ? "end" : "internal",
  };
}
