import type { UserIntent } from "@delivery-agents/core";

const INTENT_KEYWORDS: Array<{ intent: UserIntent; patterns: RegExp[] }> = [
  {
    intent: "implement_ticket",
    patterns: [/\bimplement\b/i, /\bbuild\b/i, /\bdevelop\b/i, /\bproj-\d+/i],
  },
  {
    intent: "update_standards",
    patterns: [
      /\bupdate coding standards?\b/i,
      /\brefresh standards?\b/i,
      /\bcoding standard\b/i,
    ],
  },
  {
    intent: "internal_query",
    patterns: [/\bpolicy\b/i, /\binternal\b/i, /\brunbook\b/i, /\bwhat does .+ say\b/i],
  },
  {
    intent: "summarize_ticket",
    patterns: [/\bsummarize\b/i, /\bsummary of\b/i, /\bticket\b/i],
  },
  {
    intent: "fix_tests",
    patterns: [/\bfix tests?\b/i, /\bfailing tests?\b/i, /\btest failures?\b/i],
  },
];

export function classifyIntentByKeywords(input: string): UserIntent {
  for (const { intent, patterns } of INTENT_KEYWORDS) {
    if (patterns.some((pattern) => pattern.test(input))) {
      return intent;
    }
  }
  return "unknown";
}

export async function classifyIntent(input: string): Promise<UserIntent> {
  const keywordIntent = classifyIntentByKeywords(input);
  if (keywordIntent !== "unknown") {
    return keywordIntent;
  }

  return "unknown";
}

export function extractTicketId(input: string): string | null {
  const match = input.match(/\b([A-Z]+-\d+)\b/);
  return match?.[1] ?? null;
}

export function extractBranchRef(input: string): string {
  const branchMatch = input.match(/\bbranch[:\s]+([^\s]+)/i);
  if (branchMatch?.[1]) {
    return branchMatch[1];
  }
  const ticketId = extractTicketId(input);
  if (ticketId) {
    return `feature/${ticketId.toLowerCase()}`;
  }
  return "feature/work";
}
