import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { confluenceHtmlToMarkdown } from "../parsing/html-to-markdown.js";
import { parseConfluencePageHeuristic } from "../parsing/heuristic.js";
import { parseTicketFromPage } from "../parsing/parse-ticket.js";
import type { ConfluencePageRaw } from "../types/index.js";

const fixtureDir = dirname(fileURLToPath(import.meta.url));
const samplePage = JSON.parse(
  readFileSync(join(fixtureDir, "../../fixtures/sample-ticket-page.json"), "utf8"),
) as ConfluencePageRaw;

describe("confluenceHtmlToMarkdown", () => {
  it("converts headings and lists from fixture page", () => {
    const html = samplePage.body?.storage?.value ?? "";
    const markdown = confluenceHtmlToMarkdown(html);

    expect(markdown).toContain("Description");
    expect(markdown).toContain("Acceptance Criteria");
    expect(markdown).toContain("payment.succeeded");
    expect(markdown).toContain("Payment API Guide");
  });
});

describe("parseConfluencePageHeuristic", () => {
  it("extracts acceptance criteria from markdown", () => {
    const { ticket } = parseConfluencePageHeuristic(
      samplePage,
      "PROJ-456",
      "https://confluence.example.com/wiki",
    );

    expect(ticket.ticketId).toBe("PROJ-456");
    expect(ticket.acceptanceCriteria.length).toBeGreaterThanOrEqual(3);
    expect(ticket.description).toContain("webhook");
  });
});

describe("parseTicketFromPage", () => {
  it("falls back to heuristic when bedrock is mocked", async () => {
    const result = await parseTicketFromPage(
      samplePage,
      "PROJ-456",
      "https://confluence.example.com/wiki",
    );

    expect(result.parseMethod).toBe("heuristic");
    expect(result.ticket.acceptanceCriteria.length).toBeGreaterThanOrEqual(3);
    expect(result.markdown.length).toBeGreaterThan(0);
  });
});
