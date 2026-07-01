import { getEnv } from "@delivery-agents/core";
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { parseTicketFromPage } from "../parsing/parse-ticket.js";
import type {
  ConfluencePageRaw,
  ConfluenceSearchResponse,
  ParsedTicketResult,
} from "../types/index.js";
import { withConfluenceMcp } from "./mcp-session.js";
import { parseToolJson, withTimeout } from "./tool-guard.js";

const TOOL_TIMEOUT_MS = 30_000;

async function fetchPageByTicketId(
  client: Client,
  ticketId: string,
  spaceKey: string,
): Promise<ConfluencePageRaw> {
  const searchResult = await withTimeout(
    client.callTool({
      name: "confluence_search",
      arguments: {
        query: ticketId,
        spaceKey,
      },
    }),
    TOOL_TIMEOUT_MS,
    "confluence_search",
  );

  const search = parseToolJson<ConfluenceSearchResponse>(searchResult);
  const page = search.results[0];
  if (!page) {
    throw new Error(`No Confluence page found for ticket ${ticketId}`);
  }

  return page;
}

export async function fetchTicketFromConfluence(
  ticketId: string,
  options: { spaceKey: string; pageId?: string },
): Promise<ParsedTicketResult> {
  const env = getEnv();
  const baseUrl =
    env.CONFLUENCE_BASE_URL ?? "https://confluence.example.com/wiki";

  return withConfluenceMcp(async (client) => {
    let page: ConfluencePageRaw;

    if (options.pageId) {
      const result = await withTimeout(
        client.callTool({
          name: "confluence_get_page",
          arguments: { pageId: options.pageId },
        }),
        TOOL_TIMEOUT_MS,
        "confluence_get_page",
      );
      page = parseToolJson<ConfluencePageRaw>(result);
    } else {
      page = await fetchPageByTicketId(client, ticketId, options.spaceKey);
    }

    return parseTicketFromPage(page, ticketId, baseUrl);
  });
}
