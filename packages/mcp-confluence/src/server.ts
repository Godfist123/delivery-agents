#!/usr/bin/env node
import { loadEnv } from "@delivery-agents/core";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ConfluenceApi } from "./api/confluence-api.js";
import { registerConfluenceTools } from "./mcp/tools.js";

async function main(): Promise<void> {
  const env = loadEnv();

  if (
    !env.CONFLUENCE_BASE_URL ||
    !env.CONFLUENCE_EMAIL ||
    !env.CONFLUENCE_API_TOKEN
  ) {
    throw new Error(
      "CONFLUENCE_BASE_URL, CONFLUENCE_EMAIL, and CONFLUENCE_API_TOKEN are required",
    );
  }

  const server = new McpServer({
    name: "mcp-confluence",
    version: "0.1.0",
  });

  const api = new ConfluenceApi(
    env.CONFLUENCE_BASE_URL,
    env.CONFLUENCE_EMAIL,
    env.CONFLUENCE_API_TOKEN,
  );

  registerConfluenceTools(server, api);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error("mcp-confluence failed to start:", error);
  process.exit(1);
});
