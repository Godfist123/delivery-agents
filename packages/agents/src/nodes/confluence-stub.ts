import type { Ticket } from "@delivery-agents/core";

export function buildStubTicket(ticketId: string): Ticket {
  return {
    ticketId,
    title: `[stub] ${ticketId} feature request`,
    description:
      "Stub Confluence content. Set MOCK_CONFLUENCE=false with valid credentials for real pages.",
    acceptanceCriteria: [
      "Implement the requested feature",
      "Add unit tests with Vitest",
      "Follow coding-standard.md conventions",
    ],
    linkedPages: [],
    rawUrl: `https://confluence.example.com/pages/${ticketId}`,
  };
}
