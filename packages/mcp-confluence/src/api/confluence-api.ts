import type {
  ConfluencePageRaw,
  ConfluenceSearchResponse,
} from "../types/index.js";

export class ConfluenceApi {
  constructor(
    private baseUrl: string,
    private email: string,
    private apiToken: string,
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private authHeader(): string {
    const credentials = Buffer.from(`${this.email}:${this.apiToken}`).toString(
      "base64",
    );
    return `Basic ${credentials}`;
  }

  private async request<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        Authorization: this.authHeader(),
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`Confluence ${res.status}: ${await res.text()}`);
    }

    return res.json() as Promise<T>;
  }

  async getPage(pageId: string): Promise<ConfluencePageRaw> {
    return this.request<ConfluencePageRaw>(
      `/rest/api/content/${encodeURIComponent(pageId)}?expand=body.storage,_links`,
    );
  }

  async search(
    query: string,
    spaceKey?: string,
  ): Promise<ConfluenceSearchResponse> {
    const escapedQuery = query.replace(/"/g, '\\"');
    const cql = spaceKey
      ? `space="${spaceKey}" AND text ~ "${escapedQuery}"`
      : `text ~ "${escapedQuery}"`;

    return this.request<ConfluenceSearchResponse>(
      `/rest/api/content/search?cql=${encodeURIComponent(cql)}&expand=body.storage,_links&limit=5`,
    );
  }

  async getPageByTitle(
    spaceKey: string,
    title: string,
  ): Promise<ConfluencePageRaw> {
    const data = await this.request<{ results: ConfluencePageRaw[] }>(
      `/rest/api/content?spaceKey=${encodeURIComponent(spaceKey)}&title=${encodeURIComponent(title)}&expand=body.storage,_links`,
    );

    const page = data.results[0];
    if (!page) {
      throw new Error(`Confluence page not found: ${spaceKey}/${title}`);
    }

    return page;
  }
}
