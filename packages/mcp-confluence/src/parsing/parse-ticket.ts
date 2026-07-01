import { getEnv } from "@delivery-agents/core";
import type { ConfluencePageRaw, ParsedTicketResult } from "../types/index.js";
import { validateTicketGrounding } from "./grounding.js";
import {
  buildPageRawUrl,
  parseMarkdownHeuristic,
} from "./heuristic.js";
import { confluenceHtmlToMarkdown } from "./html-to-markdown.js";
import { parseTicketWithLlm } from "./llm-ticket.js";

export async function parseTicketFromPage(
  page: ConfluencePageRaw,
  ticketId: string,
  baseUrl: string,
): Promise<ParsedTicketResult> {
  const html = page.body?.storage?.value ?? "";
  const markdown = confluenceHtmlToMarkdown(html);
  const rawUrl = buildPageRawUrl(page, baseUrl);
  const env = getEnv();

  if (!env.MOCK_BEDROCK) {
    try {
      const llmTicket = await parseTicketWithLlm({
        markdown,
        ticketId,
        pageTitle: page.title,
        rawUrl,
      });
      const grounding = validateTicketGrounding(llmTicket, markdown);

      if (grounding.ok) {
        return {
          ticket: llmTicket,
          markdown,
          parseMethod: "llm",
        };
      }
    } catch {
      // Fall through to heuristic parsing.
    }
  }

  const ticket = parseMarkdownHeuristic(
    markdown,
    ticketId,
    page.title,
    rawUrl,
  );

  return {
    ticket,
    markdown,
    parseMethod: "heuristic",
  };
}
