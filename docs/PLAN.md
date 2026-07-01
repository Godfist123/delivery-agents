# Multi-Agent AI Delivery System — Architecture Plan

A **TypeScript** multi-agent prototype using **Amazon Bedrock**, **RAG**, **MCP (Model Context Protocol)**, and **LangGraph** to support software delivery workflows: reading tickets, consulting internal docs, maintaining coding standards, implementing code, and running tests.

> **Language policy:** TypeScript end-to-end — application code, MCP servers, API layer, infrastructure (AWS CDK), and agent orchestration.

---

## Table of Contents

1. [Goals & Scope](#1-goals--scope)
2. [High-Level Architecture](#2-high-level-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Agent Specifications](#4-agent-specifications)
5. [LangGraph Orchestration](#5-langgraph-orchestration)
6. [MCP Servers](#6-mcp-servers)
7. [RAG Knowledge Bases](#7-rag-knowledge-bases)
8. [Bedrock Model Assignment](#8-bedrock-model-assignment)
9. [Security & Access Control](#9-security--access-control)
10. [Project Structure](#10-project-structure)
11. [Phased Implementation Roadmap](#11-phased-implementation-roadmap)
12. [Example End-to-End Run](#12-example-end-to-end-run)
13. [Risks & Mitigations](#13-risks--mitigations)
14. [Open Decisions](#14-open-decisions)
15. [Dependencies](#15-dependencies)

---

## 1. Goals & Scope

### Primary Goal

Build a **software delivery assistant** that coordinates five specialist agents to:

- Read requirements from **Confluence**
- Retrieve context from **company internal resources**
- Maintain a living **`coding-standard.md`** derived from the git codebase
- **Implement TypeScript code** aligned with standards and tickets
- **Write and run tests**, with feedback loops when tests fail

### Success Criteria (v1)

- User submits one request (e.g. "Implement PROJ-456") → system routes → retrieves context → writes code → runs tests → returns a report with PR link and citations
- Agent steps are observable (LangSmith / CloudWatch)
- Models are swappable via Bedrock
- Each agent uses only the tools and data sources it needs (least privilege)
- Entire codebase compiles under strict TypeScript (`strict: true`)

---

## 2. High-Level Architecture

```mermaid
flowchart TB
    User[Developer / PM] --> API[Hono API / CLI]
    API --> Orchestrator[LangGraph Orchestrator]

    Orchestrator --> Router[Router Agent]
    Router --> Confluence[Confluence Agent]
    Router --> Internal[Internal Resources Agent]
    Router --> Standards[Code Standards Agent]
    Router --> Coder[Coding Agent]
    Router --> Tester[Testing Agent]

    Confluence --> MCP_Conf[MCP: Confluence API]
    Internal --> RAG_Int[RAG: Internal KB]
    Standards --> MCP_Git[MCP: Git / GitHub]
    Standards --> RAG_Std[RAG: coding-standard.md]
    Coder --> MCP_FS[MCP: Filesystem / Git]
    Coder --> RAG_Int
    Coder --> RAG_Std
    Tester --> MCP_FS
    Tester --> MCP_Test[MCP: Vitest / CI]

    Confluence --> Bedrock[Amazon Bedrock]
    Internal --> Bedrock
    Standards --> Bedrock
    Coder --> Bedrock
    Tester --> Bedrock
    Router --> Bedrock
```

**Core principle:** LangGraph owns orchestration and shared state; Bedrock powers reasoning; RAG supplies private knowledge; MCP supplies live external actions — all implemented in TypeScript.

---

## 3. Technology Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Language | **TypeScript 5.x** | Type safety across agents, tools, and infra |
| Runtime | **Node.js 22 LTS** | Native TS support, strong MCP/LangChain ecosystem |
| Orchestration | **@langchain/langgraph** | Stateful multi-agent graphs, cycles, human-in-the-loop |
| LLM runtime | **Amazon Bedrock** via **@langchain/aws** | Claude, Llama, Nova; managed, IAM-integrated |
| AWS SDK | **@aws-sdk/client-bedrock-runtime**, **@aws-sdk/client-bedrock-agent** | Retrieve, invoke, KB access |
| Embeddings | **Bedrock Titan Embeddings** or **Cohere Embed** | Native Bedrock integration |
| RAG (managed) | **Amazon Bedrock Knowledge Bases** | Fastest prototype path (S3 → chunk → embed → retrieve) |
| RAG (custom) | **@langchain/community** + OpenSearch Serverless / pgvector | More control over chunking/reranking |
| Tool protocol | **MCP** via **@modelcontextprotocol/sdk** | Standard tool/data exposure to agents |
| MCP transport | **stdio** (local dev) or **Streamable HTTP** (remote) | stdio for dev; HTTP for production |
| API layer | **Hono** (local) or **Lambda + API Gateway** (AWS) | Lightweight, TypeScript-native REST |
| CLI | **tsx** + **commander** | Run workflows from terminal |
| Observability | **LangSmith** + **CloudWatch** | Trace agent steps and token usage |
| IaC | **AWS CDK (TypeScript)** | Provision Bedrock KB, S3, IAM, Lambda |
| Project tests | **Vitest** | Fast TS-native test runner for this repo |
| Lint / format | **ESLint** + **Prettier** | Enforced coding standards |

---

## 4. Agent Specifications

### Agent Overview

| Agent | Primary Job | Data Source | Tools (MCP) |
|-------|-------------|-------------|-------------|
| **Code Standards** | Review git repo, infer patterns, maintain `coding-standard.md` | Git history, file tree, existing docs | Git MCP, GitHub MCP, filesystem |
| **Confluence** | Read tickets/specs from Confluence pages | Confluence REST API | Custom Confluence MCP server (TS) |
| **Internal Resources** | Answer from company wikis, policies, runbooks | S3 / SharePoint / internal wiki | RAG (Bedrock KB) + optional MCP |
| **Coding** | Implement features/fixes per ticket + standards | Repo + context from other agents | Filesystem, Git, optional IDE MCP |
| **Testing** | Write/run tests, report coverage & failures | Repo + test configs | Test runner MCP, CI MCP, filesystem |

All agents share a **LangGraph state** and are invoked by a **Router** that decides which agents run and in what order.

---

### 4.1 Code Standards Agent

**Purpose:** Periodically (or on demand) scan the repo and produce/update a living coding standard document.

**Inputs:**
- Git repo URL / local clone
- Optional: existing `coding-standard.md`, `CONTRIBUTING.md`, ESLint/Prettier configs

**Process:**
1. Clone or pull latest via **Git MCP**
2. Sample key paths: `src/`, `tests/`, configs (`eslint.config.js`, `tsconfig.json`, etc.)
3. Analyze patterns: naming, folder structure, error handling, test style
4. Compare with existing `coding-standard.md` if present
5. Generate/update markdown with sections: naming, imports, testing, PR conventions

**Outputs:**
- `coding-standard.md` (committed or PR)
- Structured summary in graph state:

```typescript
interface StandardsSummary {
  conventions: string[];
  examples: string[];
}
```

**RAG role:** After first generation, index `coding-standard.md` into a **Standards Knowledge Base** so the Coding Agent can retrieve it quickly.

**Bedrock model:** Claude Sonnet (strong code analysis)

---

### 4.2 Confluence Ticket Agent

**Purpose:** Fetch and parse Confluence pages (tickets, specs, acceptance criteria).

**Inputs:**
- Page ID, URL, or Jira-linked Confluence page
- Space key + page title search

**Process:**
1. **Confluence MCP** → `getPage`, `searchPages`, `getPageChildren`
2. Parse HTML/storage format → extract: title, description, AC, links, assignee
3. Normalize into structured ticket object

**Outputs (in state):**

```typescript
interface Ticket {
  ticketId: string;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  linkedPages: string[];
  rawUrl: string;
}
```

**MCP server:** Custom **Confluence MCP** (TypeScript) wrapping Atlassian REST API (`/wiki/rest/api/content/...`). Auth: API token + email (store in Secrets Manager).

**Bedrock model:** Haiku for fetch/summarize; Sonnet for complex spec parsing

---

### 4.3 Internal Resources Agent

**Purpose:** Retrieve answers from company-internal docs (HR policies, infra runbooks, API catalogs, architecture docs).

**Inputs:** Natural language question or topic from ticket/other agents

**Process:**
1. Query **Bedrock Knowledge Base** indexed from:
   - Internal wiki exports
   - S3 bucket of PDFs/Markdown
   - SharePoint (via ingest pipeline)
2. Return ranked chunks with citations
3. Optionally call **Internal API MCP** for live lookups (service registry, env vars doc)

**Outputs:**

```typescript
interface InternalResourceResult {
  answer: string;
  sources: Array<{
    title: string;
    url: string;
    snippet: string;
    score: number;
  }>;
  confidence: "high" | "medium" | "low";
}
```

**RAG:** Dedicated **Internal KB** — separate from code standards KB for access control and cleaner retrieval.

**Bedrock model:** Haiku for retrieval query expansion; Sonnet for synthesis

---

### 4.4 Coding Agent

**Purpose:** Implement TypeScript code changes aligned with ticket, standards, and internal constraints.

**Inputs (from state):**
- Ticket from Confluence Agent
- `coding-standard.md` chunks from Standards RAG
- Relevant internal docs (API patterns, deployment rules) from Internal Agent
- Target repo path / branch

**Process:**
1. Plan: files to create/modify, approach
2. Read repo via **Filesystem / Git MCP**
3. Generate/edit `.ts` / `.tsx` files (Bedrock + tool loop)
4. Optional: human approval node before write/commit
5. Create branch, commit, open PR via **GitHub MCP**

**Outputs:**
- File diffs, branch name, PR URL
- Implementation notes for Testing Agent

**Guardrails:**
- Must cite which standard rules were followed
- Read-only on `main`; writes only on feature branches
- Max file/token limits per turn
- Generated code must pass `tsc --noEmit`

**Bedrock model:** Claude Sonnet (code generation)

---

### 4.5 Testing Agent

**Purpose:** Add/update tests, run suite, report results.

**Inputs:**
- Code changes from Coding Agent
- Acceptance criteria from Confluence Agent
- Test conventions from Standards RAG

**Process:**
1. Identify test framework (**Vitest** or **Jest**) from repo `package.json`
2. Generate unit/integration tests mapped to AC
3. Run tests via **Test Runner MCP** (`pnpm test`, `vitest run`, etc.)
4. Parse failures → feedback loop to Coding Agent (optional cycle, max 3 iterations)
5. Report coverage if available

**Outputs:**

```typescript
interface TestResults {
  testsAdded: string[];
  testsRun: number;
  passed: number;
  failed: number;
  failures: Array<{
    test: string;
    message: string;
    file: string;
  }>;
  coveragePct?: number;
}
```

**MCP:** Filesystem + sandboxed test runner MCP + optional CI MCP (GitHub Actions status)

**Bedrock model:** Sonnet for test generation; Haiku for parsing logs

---

## 5. LangGraph Orchestration

### 5.1 Shared State

```typescript
import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";

export const DeliveryStateAnnotation = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  userIntent: Annotation<string>(),
  ticket: Annotation<Ticket | null>(),
  internalContext: Annotation<InternalResourceResult[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  codingStandards: Annotation<Array<{ content: string; source: string }>>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  repoRef: Annotation<string>(),
  codePlan: Annotation<Record<string, unknown> | null>(),
  codeChanges: Annotation<Array<{ path: string; diff: string }>>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
  testResults: Annotation<TestResults | null>(),
  finalReport: Annotation<string>(),
  nextAgent: Annotation<string>(),
});

export type DeliveryState = typeof DeliveryStateAnnotation.State;
```

### 5.2 Graph Builder (Skeleton)

```typescript
import { StateGraph, START, END } from "@langchain/langgraph";
import { DeliveryStateAnnotation } from "./state.js";
import { routerNode, routeByIntent } from "./router.js";
import { confluenceNode } from "./nodes/confluence-agent.js";
import { internalNode } from "./nodes/internal-agent.js";
import { standardsNode } from "./nodes/standards-agent.js";
import { codingNode } from "./nodes/coding-agent.js";
import { testingNode } from "./nodes/testing-agent.js";

export function buildDeliveryGraph() {
  const graph = new StateGraph(DeliveryStateAnnotation)
    .addNode("router", routerNode)
    .addNode("confluence", confluenceNode)
    .addNode("internal", internalNode)
    .addNode("standards", standardsNode)
    .addNode("coding", codingNode)
    .addNode("testing", testingNode)
    .addEdge(START, "router")
    .addConditionalEdges("router", routeByIntent)
    .addEdge("confluence", "internal")
    .addEdge("internal", "standards")
    .addEdge("standards", "coding")
    .addConditionalEdges("testing", (state) =>
      state.testResults?.failed ? "coding" : END
    )
    .addEdge("coding", "testing");

  return graph.compile();
}
```

### 5.3 Router Logic

| User Intent | Agent Sequence |
|-------------|----------------|
| `"implement <ticket>"` | Confluence → Internal (parallel) → Standards → Coding → Testing |
| `"update coding standards"` | Standards only |
| `"what does policy X say"` | Internal only |
| `"summarize ticket X"` | Confluence only |
| `"fix tests for branch Y"` | Standards → Testing → (Coding if fixes needed) |

### 5.4 Workflow A — Implement a Confluence Ticket

```mermaid
sequenceDiagram
    User->>Router: Implement PROJ-123
    Router->>Confluence: Fetch ticket
    Router->>Internal: Get related internal docs
    Router->>Standards: Load coding-standard.md
    Standards->>Standards: (optional) Refresh from git
    Router->>Coding: Plan + implement
    Coding->>Testing: Run tests
    alt tests fail
        Testing->>Coding: Fix loop (max 3)
    end
    Testing->>User: Report + PR link
```

### 5.5 Workflow B — Refresh Coding Standards

```
Router → Code Standards Agent → Git scan → Update coding-standard.md → Re-index RAG
```

### 5.6 Workflow C — Research Only

```
Router → Confluence + Internal Resources → Synthesizer → User
```

### 5.7 LangGraph Capabilities Used

- **Conditional edges** — routing by intent
- **Parallel branches** — Confluence + Internal Resources concurrently (`graph.addNode` + fan-out)
- **Checkpoints** — resume conversations (`@langchain/langgraph-checkpoint-sqlite` dev, Redis prod)
- **Human approval nodes** — optional gate before commits/PRs (`interrupt()`)

---

## 6. MCP Servers

| MCP Server | Used By | Priority | Implementation |
|------------|---------|----------|----------------|
| **Git / GitHub** | Standards, Coding, Testing | P0 | `@modelcontextprotocol/server-github` or custom TS server |
| **Filesystem** | Coding, Testing | P0 | `@modelcontextprotocol/server-filesystem` |
| **Confluence (custom)** | Confluence Agent | P0 | TypeScript MCP server in `packages/mcp-confluence/` |
| **Test runner (custom)** | Testing Agent | P0 | TypeScript MCP server wrapping Vitest CLI |
| **Shell (sandboxed)** | Testing Agent | P1 | Custom TS server with allowlisted commands |
| **Internal API (custom)** | Internal Agent | P2 | TypeScript MCP server for internal REST APIs |

### Confluence MCP — Minimal Tool Set

```typescript
// packages/mcp-confluence/src/tools.ts
export const tools = [
  {
    name: "confluence_get_page",
    description: "Fetch a Confluence page by ID",
    inputSchema: { pageId: "string" },
  },
  {
    name: "confluence_search",
    description: "Search Confluence pages in a space",
    inputSchema: { query: "string", spaceKey: "string" },
  },
  {
    name: "confluence_get_page_by_title",
    description: "Fetch a page by space and title",
    inputSchema: { spaceKey: "string", title: "string" },
  },
] as const;
```

### MCP Integration Pattern

```
LangGraph Agent Node (TypeScript)
    ↓
McpClient (@modelcontextprotocol/sdk/client)
    ↓
McpToolAdapter (MCP tool schema → LangChain DynamicStructuredTool)
    ↓
MCP Servers (TypeScript, one per domain)
```

**Implementation notes:**
- Assign MCP tools only to agents that need them (least privilege)
- Add a tool guard wrapper: validate args with Zod, enforce timeouts, redact secrets
- stdio transport for local dev; Streamable HTTP for deployed services
- Each MCP server is its own package in the monorepo

---

## 7. RAG Knowledge Bases

Split into **two Bedrock Knowledge Bases** for clarity and IAM:

| Knowledge Base | Contents | Consumers |
|----------------|----------|-----------|
| **standards-kb** | `coding-standard.md`, ESLint docs, CONTRIBUTING | Coding, Testing, Standards |
| **internal-kb** | Wiki, runbooks, policies, architecture | Internal, Coding (context) |

### Retriever (TypeScript)

```typescript
import {
  AmazonKnowledgeBaseRetriever,
} from "@langchain/aws";
import { BedrockAgentRuntimeClient } from "@aws-sdk/client-bedrock-agent-runtime";

export function createInternalRetriever(knowledgeBaseId: string) {
  return new AmazonKnowledgeBaseRetriever({
    knowledgeBaseId,
    region: process.env.AWS_REGION ?? "us-east-1",
    client: new BedrockAgentRuntimeClient({ region: process.env.AWS_REGION }),
    retrievalConfiguration: {
      vectorSearchConfiguration: { numberOfResults: 5 },
    },
  });
}
```

### Ingestion Flow

```
Standards Agent writes coding-standard.md to git
    → S3 sync
    → Bedrock KB sync job
    → Available for RAG retrieval
```

### RAG Best Practices

- Return structured chunks: `content`, `source`, `score`, `page`
- Let agents decide if retrieval is sufficient or needs re-query
- Pass citations through to final report explicitly
- Require Synthesizer to reject uncited claims

---

## 8. Bedrock Model Assignment

| Agent | Model | Reason |
|-------|-------|--------|
| Router | Nova Lite / Claude Haiku | Fast routing |
| Confluence | Haiku → Sonnet if needed | Fetch vs deep parse |
| Internal Resources | Haiku + RAG | Retrieval-heavy |
| Code Standards | Sonnet | Code pattern analysis |
| Coding | Sonnet | Code quality |
| Testing | Sonnet (gen) / Haiku (logs) | Test logic vs log parsing |

### Bedrock LLM Factory (TypeScript)

```typescript
import { ChatBedrockConverse } from "@langchain/aws";

export function createBedrockModel(modelId: string, maxTokens = 4096) {
  return new ChatBedrockConverse({
    model: modelId,
    region: process.env.AWS_REGION ?? "us-east-1",
    maxTokens,
    temperature: 0.2,
  });
}
```

### Bedrock Setup Checklist

- [ ] Enable models in Bedrock console (region, e.g. `us-east-1`)
- [ ] IAM role with `bedrock:InvokeModel`, `bedrock:Retrieve*`
- [ ] Use `ChatBedrockConverse` from `@langchain/aws`
- [ ] Configure retries, timeouts, max tokens per agent
- [ ] Track token usage per agent for cost visibility

---

## 9. Security & Access Control

| Component | Policy |
|-----------|--------|
| **Confluence MCP** | Service account scoped to specific spaces |
| **Git MCP** | Read for Standards; write scoped to bot user / feature branches only |
| **Internal KB** | IAM + optional metadata filters by department |
| **Test MCP** | Run in isolated container; no prod credentials |
| **Secrets** | Atlassian token, GitHub PAT → AWS Secrets Manager |
| **Prompt injection** | Sanitize retrieved content; separate system/user context |
| **Env validation** | Zod schema in `src/config/env.ts`; fail fast on boot |

---

## 10. Project Structure

Monorepo layout using **pnpm workspaces**:

```
delivery-agents/
├── packages/
│   ├── core/                           # shared types, utils, config
│   │   ├── src/
│   │   │   ├── types/
│   │   │   │   ├── ticket.ts
│   │   │   │   ├── test-results.ts
│   │   │   │   └── index.ts
│   │   │   └── config/env.ts           # Zod env validation
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── agents/                         # LangGraph graph + agent nodes
│   │   ├── src/
│   │   │   ├── graph/
│   │   │   │   ├── state.ts
│   │   │   │   ├── router.ts
│   │   │   │   ├── builder.ts
│   │   │   │   └── workflows.ts
│   │   │   ├── nodes/
│   │   │   │   ├── confluence-agent.ts
│   │   │   │   ├── internal-agent.ts
│   │   │   │   ├── standards-agent.ts
│   │   │   │   ├── coding-agent.ts
│   │   │   │   └── testing-agent.ts
│   │   │   ├── llm/bedrock.ts
│   │   │   ├── rag/
│   │   │   │   ├── standards-retriever.ts
│   │   │   │   └── internal-retriever.ts
│   │   │   ├── mcp/
│   │   │   │   ├── client.ts
│   │   │   │   └── tool-adapter.ts
│   │   │   └── prompts/                # one file per agent
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── api/                            # Hono REST API
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   └── routes/chat.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── cli/                            # commander CLI entry
│   │   ├── src/index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── mcp-confluence/                 # custom Confluence MCP server
│   │   ├── src/index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── mcp-test-runner/                # custom Vitest MCP server
│       ├── src/index.ts
│       ├── package.json
│       └── tsconfig.json
├── infra/                              # AWS CDK (TypeScript)
│   ├── lib/delivery-agents-stack.ts
│   ├── bin/app.ts
│   ├── package.json
│   └── tsconfig.json
├── standards/
│   └── coding-standard.md              # generated artifact
├── data/                               # sample docs for RAG dev
├── docs/
│   └── PLAN.md                         # this document
├── package.json                        # workspace root
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .env.example
└── README.md
```

---

## 11. Phased Implementation Roadmap

### Phase 0 — Foundation (Week 1)

- AWS account, Bedrock access, IAM roles
- pnpm monorepo with TypeScript strict mode
- `@langchain/langgraph` + `@langchain/aws` wired up
- Single Bedrock LLM call working
- Hono `/chat` endpoint
- LangSmith tracing enabled

### Phase 1 — LangGraph Skeleton (Week 1)

- Shared `DeliveryStateAnnotation`
- Router node with conditional edges
- Stub nodes for all five agents

### Phase 2 — Confluence Agent (Week 2)

- Custom Confluence MCP server (`packages/mcp-confluence/`)
- Fetch and parse ticket pages
- Structured `Ticket` output in state

### Phase 3 — Internal Resources Agent (Week 2)

- Bedrock Knowledge Base for internal docs
- `AmazonKnowledgeBaseRetriever` + citation formatting
- Internal Agent node

### Phase 4 — Code Standards Agent (Week 3)

- Git / GitHub MCP integration
- Repo analysis → generate `coding-standard.md`
- Index into standards-kb

### Phase 5 — Coding Agent (Week 3)

- Read/write via filesystem + git MCP
- Consume ticket, standards, and internal context
- Feature branch commits; optional PR creation
- Validate output with `tsc --noEmit`

### Phase 6 — Testing Agent (Week 4)

- Test runner MCP (`packages/mcp-test-runner/`) wrapping Vitest
- Generate tests from acceptance criteria
- Fix loop back to Coding Agent (max 3 iterations)

### Phase 7 — End-to-End & Hardening (Week 4)

- Full ticket → code → tests → PR workflow
- Human approval gates (optional, via LangGraph `interrupt`)
- Eval set (10–20 test scenarios)
- Deploy via AWS CDK: Lambda + API Gateway
- CloudWatch dashboards (latency, tokens, retrieval hit rate)

---

## 12. Example End-to-End Run

**User:** `Implement Confluence page PROJ-456 on branch feature/proj-456`

1. **Router** → classifies intent as `implement_ticket`
2. **Confluence Agent** → fetches spec + acceptance criteria
3. **Internal Agent** → retrieves "Payment API integration guide"
4. **Standards Agent** → loads latest `coding-standard.md` from RAG (refreshes from git if stale)
5. **Coding Agent** → implements TypeScript on `feature/proj-456`, opens PR
6. **Testing Agent** → adds Vitest tests, runs suite, 2 failures → loops once → all pass
7. **Final report** → PR URL, test summary, standards compliance checklist

---

## 13. Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Agent loops / runaway cost | Max iterations per graph; token budgets per node |
| RAG hallucination | Require citations; reject uncited claims in final report |
| MCP tool failures | Retry with backoff; graceful degradation to RAG-only |
| Prompt injection via docs | Sanitize retrieved content; separate system/user context |
| Latency | Parallel Confluence + Internal; cache frequent retrievals |
| Unsafe code writes | Human approval node; branch-scoped write permissions |
| Invalid generated TS | Run `tsc --noEmit` in Testing Agent before merge |

---

## 14. Open Decisions

Confirm before implementation:

| # | Decision | Options | Default Assumption |
|---|----------|---------|-------------------|
| 1 | Git host | GitHub, GitLab, Bitbucket | GitHub |
| 2 | Confluence | Cloud or Data Center | Confluence Cloud |
| 3 | Internal docs source | S3, Confluence spaces, SharePoint | S3 |
| 4 | Test framework | Vitest, Jest | Vitest |
| 5 | Human in the loop | Require approval before commits/PRs | Yes for writes |
| 6 | Monorepo tool | pnpm, npm workspaces | pnpm |

---

## 15. Dependencies

### Root `package.json`

```json
{
  "name": "delivery-agents",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22" },
  "scripts": {
    "build": "pnpm -r build",
    "dev": "pnpm --filter @delivery-agents/api dev",
    "test": "vitest run",
    "typecheck": "pnpm -r typecheck",
    "lint": "eslint ."
  }
}
```

### Core packages (`packages/agents/package.json`)

```json
{
  "dependencies": {
    "@langchain/langgraph": "^0.2",
    "@langchain/langgraph-checkpoint-sqlite": "^0.1",
    "@langchain/core": "^0.3",
    "@langchain/aws": "^0.1",
    "@aws-sdk/client-bedrock-runtime": "^3",
    "@aws-sdk/client-bedrock-agent-runtime": "^3",
    "@modelcontextprotocol/sdk": "^1",
    "zod": "^3"
  },
  "devDependencies": {
    "typescript": "^5",
    "vitest": "^3",
    "@types/node": "^22"
  }
}
```

### API package (`packages/api/package.json`)

```json
{
  "dependencies": {
    "@delivery-agents/agents": "workspace:*",
    "hono": "^4",
    "@hono/node-server": "^1"
  }
}
```

### Infrastructure (`infra/package.json`)

```json
{
  "dependencies": {
    "aws-cdk-lib": "^2",
    "constructs": "^10"
  },
  "devDependencies": {
    "typescript": "^5",
    "aws-cdk": "^2"
  }
}
```

---

## Next Steps

1. Confirm open decisions in [Section 14](#14-open-decisions)
2. Scaffold the pnpm monorepo per [Section 10](#10-project-structure)
3. Begin Phase 0–1: LangGraph skeleton + Bedrock connectivity in TypeScript
4. Implement Confluence MCP server (Phase 2) as the first external integration
