import type { Ticket } from "@delivery-agents/core";
import { getEnv } from "@delivery-agents/core";
import { z } from "zod";
import { invokeBedrock } from "../llm/bedrock.js";

const llmTicketSchema = z.object({
  title: z.string(),
  description: z.string(),
  acceptanceCriteria: z.array(z.string()),
  linkedPages: z.array(z.string()),
});

const PARSE_SYSTEM_PROMPT = `You extract structured ticket data from Confluence page markdown.
Respond with JSON only. No markdown fences or commentary.

Schema:
{
  "title": "string",
  "description": "string",
  "acceptanceCriteria": ["string"],
  "linkedPages": ["string url or page title"]
}

Rules:
- Only use information present in the source markdown.
- Do not invent acceptance criteria.
- acceptanceCriteria must be individual testable items.
- linkedPages should be URLs or linked page titles found in the markdown.`;

function extractJsonObject(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return raw.slice(start, end + 1);
  }

  return raw.trim();
}

export async function parseTicketWithLlm(input: {
  markdown: string;
  ticketId: string;
  pageTitle?: string;
  rawUrl: string;
}): Promise<Ticket> {
  const env = getEnv();
  const userPrompt = [
    `Ticket ID: ${input.ticketId}`,
    `Page title: ${input.pageTitle ?? input.ticketId}`,
    `Page URL: ${input.rawUrl}`,
    "",
    "Source markdown:",
    input.markdown,
  ].join("\n");

  const raw = await invokeBedrock(
    PARSE_SYSTEM_PROMPT,
    userPrompt,
    env.BEDROCK_MODEL_ID,
  );

  const parsed = llmTicketSchema.parse(
    JSON.parse(extractJsonObject(raw)),
  );

  return {
    ticketId: input.ticketId,
    title: parsed.title || input.pageTitle || input.ticketId,
    description: parsed.description,
    acceptanceCriteria: parsed.acceptanceCriteria,
    linkedPages: parsed.linkedPages,
    rawUrl: input.rawUrl,
  };
}
