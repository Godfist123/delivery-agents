import type { Ticket } from "@delivery-agents/core";

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function significantWords(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((word) => word.length > 3);
}

export function wordOverlapScore(claim: string, source: string): number {
  const claimWords = significantWords(claim);
  if (claimWords.length === 0) {
    return 1;
  }

  const sourceText = normalize(source);
  let matches = 0;
  for (const word of claimWords) {
    if (sourceText.includes(word)) {
      matches++;
    }
  }

  return matches / claimWords.length;
}

export interface GroundingResult {
  ok: boolean;
  issues: string[];
}

const AC_OVERLAP_THRESHOLD = 0.6;

export function validateTicketGrounding(
  ticket: Ticket,
  markdown: string,
): GroundingResult {
  const issues: string[] = [];

  if (ticket.acceptanceCriteria.length === 0) {
    issues.push("No acceptance criteria extracted");
  }

  for (const criterion of ticket.acceptanceCriteria) {
    if (wordOverlapScore(criterion, markdown) < AC_OVERLAP_THRESHOLD) {
      issues.push(`Acceptance criterion not grounded in source: ${criterion}`);
    }
  }

  for (const link of ticket.linkedPages) {
    const linkToken = link.split("/").pop() ?? link;
    if (
      !normalize(markdown).includes(normalize(link)) &&
      !normalize(markdown).includes(normalize(linkToken))
    ) {
      issues.push(`Linked page not found in source: ${link}`);
    }
  }

  return {
    ok: issues.length === 0,
    issues,
  };
}
