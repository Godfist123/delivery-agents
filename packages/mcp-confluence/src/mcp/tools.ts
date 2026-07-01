import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ConfluenceApi } from "../api/confluence-api.js";

export function registerConfluenceTools(
  server: McpServer,
  api: ConfluenceApi,
): void {
  server.registerTool(
    "confluence_get_page",
    {
      description: "Fetch a Confluence page by numeric page ID",
      inputSchema: {
        pageId: z.string().describe("Confluence page ID"),
      },
    },
    async ({ pageId }) => {
      const page = await api.getPage(pageId);
      return {
        content: [{ type: "text", text: JSON.stringify(page) }],
      };
    },
  );

  server.registerTool(
    "confluence_search",
    {
      description: "Search Confluence pages by query, optionally scoped to a space",
      inputSchema: {
        query: z.string().describe("Search text, e.g. ticket key PROJ-456"),
        spaceKey: z
          .string()
          .optional()
          .describe("Confluence space key, e.g. ENG"),
      },
    },
    async ({ query, spaceKey }) => {
      const results = await api.search(query, spaceKey);
      return {
        content: [{ type: "text", text: JSON.stringify(results) }],
      };
    },
  );

  server.registerTool(
    "confluence_get_page_by_title",
    {
      description: "Fetch a Confluence page by space key and exact title",
      inputSchema: {
        spaceKey: z.string().describe("Confluence space key"),
        title: z.string().describe("Exact page title"),
      },
    },
    async ({ spaceKey, title }) => {
      const page = await api.getPageByTitle(spaceKey, title);
      return {
        content: [{ type: "text", text: JSON.stringify(page) }],
      };
    },
  );
}
