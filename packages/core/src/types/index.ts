export interface Ticket {
  ticketId: string;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  linkedPages: string[];
  rawUrl: string;
}

export interface StandardsSummary {
  conventions: string[];
  examples: string[];
}

export interface InternalResourceSource {
  title: string;
  url: string;
  snippet: string;
  score: number;
}

export interface InternalResourceResult {
  answer: string;
  sources: InternalResourceSource[];
  confidence: "high" | "medium" | "low";
}

export interface CodeChange {
  path: string;
  diff: string;
}

export interface TestFailure {
  test: string;
  message: string;
  file: string;
}

export interface TestResults {
  testsAdded: string[];
  testsRun: number;
  passed: number;
  failed: number;
  failures: TestFailure[];
  coveragePct?: number;
}

export type UserIntent =
  | "implement_ticket"
  | "update_standards"
  | "internal_query"
  | "summarize_ticket"
  | "fix_tests"
  | "unknown";

export type AgentName =
  | "router"
  | "confluence"
  | "internal"
  | "standards"
  | "coding"
  | "testing";
