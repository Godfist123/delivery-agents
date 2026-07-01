import type { Ticket } from "@delivery-agents/core";

export interface ConfluencePageRaw {
  id: string;
  title: string;
  body?: {
    storage?: {
      value: string;
    };
  };
  _links?: {
    webui?: string;
    base?: string;
  };
}

export interface ConfluenceSearchResponse {
  results: ConfluencePageRaw[];
  size: number;
}

export type TicketParseMethod = "llm" | "heuristic";

export interface ParsedTicketResult {
  ticket: Ticket;
  markdown: string;
  parseMethod: TicketParseMethod;
}
