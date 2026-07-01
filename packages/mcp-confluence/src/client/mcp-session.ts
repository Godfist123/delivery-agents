import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

function getMcpConfluenceServerPath(): string {
  const distDir = dirname(fileURLToPath(import.meta.url));
  return join(distDir, "../server.js");
}

function envRecord(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
}

export async function withConfluenceMcp<T>(
  fn: (client: Client) => Promise<T>,
): Promise<T> {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [getMcpConfluenceServerPath()],
    env: envRecord(),
  });

  const client = new Client({
    name: "delivery-agents",
    version: "0.1.0",
  });

  await client.connect(transport);

  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}
