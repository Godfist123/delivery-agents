export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label = "operation",
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

interface McpTextContent {
  type: string;
  text?: string;
}

export function parseToolText(result: {
  content: McpTextContent[];
}): string {
  const part = result.content.find((entry) => entry.type === "text");
  if (!part?.text) {
    throw new Error("MCP tool returned no text content");
  }
  return part.text;
}

export function parseToolJson<T>(result: unknown): T {
  return JSON.parse(parseToolText(result as { content: McpTextContent[] })) as T;
}
