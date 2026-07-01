import TurndownService from "turndown";
import { gfm } from "@guyplusplus/turndown-plugin-gfm";
import { confluenceGfm } from "turndown-plugin-confluence-to-gfm";

let turndownService: TurndownService | undefined;

function getTurndownService(): TurndownService {
  if (!turndownService) {
    const service = new TurndownService({
      headingStyle: "atx",
      codeBlockStyle: "fenced",
      bulletListMarker: "-",
    });
    gfm(service);
    confluenceGfm(service);
    turndownService = service;
  }
  return turndownService;
}

/** Normalize Confluence storage XHTML into HTML Turndown can consume. */
export function prepareConfluenceStorageHtml(storage: string): string {
  let html = storage;

  html = html.replace(
    /<ac:structured-macro[^>]*ac:name="code"[^>]*>[\s\S]*?<ac:plain-text-body><!\[CDATA\[([\s\S]*?)\]\]><\/ac:plain-text-body>[\s\S]*?<\/ac:structured-macro>/gi,
    (_match, code: string) => `<pre><code>${code}</code></pre>`,
  );

  html = html.replace(
    /<ac:link>[\s\S]*?ri:content-title="([^"]+)"[\s\S]*?<\/ac:link>/gi,
    (_match, title: string) => `<a href="${title}">${title}</a>`,
  );

  html = html.replace(
    /<ac:task-list>([\s\S]*?)<\/ac:task-list>/gi,
    (_match, body: string) => {
      const items = body.replace(
        /<ac:task>[\s\S]*?<ac:task-body>([\s\S]*?)<\/ac:task-body>[\s\S]*?<\/ac:task>/gi,
        "<li>$1</li>",
      );
      return `<ul>${items}</ul>`;
    },
  );

  html = html.replace(/<ac:emoticon[^>]*ac:name="([^"]+)"[^>]*\/>/gi, ":$1:");
  html = html.replace(/<\/?(ac|ri):[^>]+>/gi, "");

  return html;
}

export function confluenceHtmlToMarkdown(html: string): string {
  const prepared = prepareConfluenceStorageHtml(html);

  try {
    return getTurndownService().turndown(prepared).trim();
  } catch {
    return prepared
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
}
