import { describe, expect, it } from "vitest";
import type { Document } from "@langchain/core/documents";
import {
  buildRetrievalOnlyAnswer,
  formatSources,
  scoreConfidence,
} from "../format-citations.js";
import { buildStubInternalResult } from "../internal-stub.js";

describe("formatSources", () => {
  it("maps LangChain documents to internal source citations", () => {
    const docs: Document[] = [
      {
        pageContent: "Deploy payment services using blue-green strategy.",
        metadata: {
          source: "s3://internal-docs/runbooks/payments.md",
          score: 0.82,
          title: "Payment Deployment Runbook",
        },
      },
    ];

    const sources = formatSources(docs);

    expect(sources).toEqual([
      {
        title: "Payment Deployment Runbook",
        url: "s3://internal-docs/runbooks/payments.md",
        snippet: "Deploy payment services using blue-green strategy.",
        score: 0.82,
      },
    ]);
  });
});

describe("scoreConfidence", () => {
  it("returns high when top score is strong", () => {
    expect(
      scoreConfidence([
        { title: "A", url: "", snippet: "", score: 0.85 },
        { title: "B", url: "", snippet: "", score: 0.5 },
      ]),
    ).toBe("high");
  });

  it("returns low when no sources", () => {
    expect(scoreConfidence([])).toBe("low");
  });
});

describe("buildRetrievalOnlyAnswer", () => {
  it("joins retrieved chunks with source headings", () => {
    const docs: Document[] = [
      { pageContent: "Use strict TypeScript.", metadata: {} },
    ];
    const sources = formatSources(docs);

    expect(buildRetrievalOnlyAnswer(sources, docs)).toContain(
      "Use strict TypeScript.",
    );
  });
});

describe("buildStubInternalResult", () => {
  it("returns a stub answer for local development", () => {
    const result = buildStubInternalResult("deployment policy");

    expect(result.answer).toContain("deployment policy");
    expect(result.sources).toHaveLength(1);
    expect(result.confidence).toBe("medium");
  });
});
