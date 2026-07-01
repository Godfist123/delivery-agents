import type { Ticket } from "@delivery-agents/core";
import type { ConfluencePageRaw } from "../types/index.js";
import { confluenceHtmlToMarkdown } from "./html-to-markdown.js";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractMarkdownSection(
  markdown: string,
  sectionName: string,
): string | null {
  const pattern = new RegExp(
    `^#{1,6}\\s*${escapeRegex(sectionName)}\\s*$([\\s\\S]*?)(?=^#{1,6}\\s|$)`,
    "im",
  );
  const match = markdown.match(pattern);
  return match?.[1]?.trim() ?? null;
}

function extractMarkdownBullets(section: string): string[] {
  const items: string[] = [];
  for (const line of section.split("\n")) {
    const match = line.match(/^\s*[-*]\s+(.+)$/);
    if (match?.[1]) {
      items.push(match[1].trim());
    }
  }
  return items;
}

function extractMarkdownLinks(markdown: string): string[] {
  const links = new Set<string>();
  const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match = linkPattern.exec(markdown);
  while (match) {
    if (match[2]) {
      links.add(match[2]);
    }
    match = linkPattern.exec(markdown);
  }
  return [...links];
}

export function buildPageRawUrl(
  page: ConfluencePageRaw,
  baseUrl: string,
): string {
  const normalizedBase = baseUrl.replace(/\/$/, "");
  if (page._links?.base && page._links?.webui) {
    return `${page._links.base}${page._links.webui}`;
  }
  return `${normalizedBase}/pages/${page.id}`;
}

export function parseMarkdownHeuristic(
  markdown: string,
  ticketId: string,
  pageTitle: string | undefined,
  rawUrl: string,
): Ticket {
  const descriptionSection =
    extractMarkdownSection(markdown, "Description") ??
    extractMarkdownSection(markdown, "Overview") ??
    extractMarkdownSection(markdown, "Summary");

  let acceptanceCriteria = extractMarkdownBullets(
    extractMarkdownSection(markdown, "Acceptance Criteria") ?? "",
  );

  if (acceptanceCriteria.length === 0) {
    acceptanceCriteria = extractMarkdownBullets(markdown).slice(0, 10);
  }

  return {
    ticketId,
    title: pageTitle ?? ticketId,
    description:
      descriptionSection?.trim() ||
      markdown.slice(0, 2000) ||
      "No description found.",
    acceptanceCriteria,
    linkedPages: extractMarkdownLinks(markdown),
    rawUrl,
  };
}

export function parseConfluencePageHeuristic(
  page: ConfluencePageRaw,
  ticketId: string,
  baseUrl: string,
): { ticket: Ticket; markdown: string } {
  const html = page.body?.storage?.value ?? "";
  const markdown = confluenceHtmlToMarkdown(html);
  const ticket = parseMarkdownHeuristic(
    markdown,
    ticketId,
    page.title,
    buildPageRawUrl(page, baseUrl),
  );

  return { ticket, markdown };
}
