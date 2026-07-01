import { isHumanMessage } from "@langchain/core/messages";
import type { DeliveryState } from "../graph/state.js";

function messageContentToText(content: unknown): string {
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") {
          return part;
        }
        if ("text" in part && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join(" ")
      .trim();
  }

  return "";
}

export function getLastHumanMessageText(
  state: DeliveryState,
): string | undefined {
  for (let index = state.messages.length - 1; index >= 0; index -= 1) {
    const message = state.messages[index];
    if (!message || !isHumanMessage(message)) {
      continue;
    }

    const text = messageContentToText(message.content);
    if (text) {
      return text;
    }
  }

  return undefined;
}

export function buildInternalQuery(state: DeliveryState): string {
  if (state.userIntent === "internal_query") {
    const humanQuery = getLastHumanMessageText(state);
    if (humanQuery) {
      return humanQuery;
    }
  }

  const ticket = state.ticket;
  if (!ticket?.ticketId && !ticket?.title) {
    return "general engineering policy and delivery standards";
  }

  return [
    ticket.title,
    ticket.description,
    ...ticket.acceptanceCriteria,
  ]
    .filter((part) => part.trim().length > 0)
    .join("\n");
}
