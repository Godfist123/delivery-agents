# Delivery Agents

TypeScript multi-agent prototype for software delivery workflows, powered by **Amazon Bedrock**, **LangGraph**, **RAG**, and **MCP**.

## Phase 0–1 (current)

- pnpm monorepo with strict TypeScript
- Bedrock LLM integration (`@langchain/aws`)
- LangGraph orchestrator with five stub agent nodes
- Hono API with `/chat` and `/llm` endpoints
- Optional LangSmith tracing

## Packages

| Package | Description |
|---------|-------------|
| `@delivery-agents/core` | Shared types and env config |
| `@delivery-agents/agents` | LangGraph graph, Bedrock client, agent nodes |
| `@delivery-agents/api` | Hono REST API |

## Prerequisites

- Node.js 22+
- pnpm 9+
- AWS credentials configured (for real Bedrock calls)

## Setup

```bash
cd delivery-agents
cp .env.example .env
pnpm install
pnpm build
```

For local development without AWS:

```bash
MOCK_BEDROCK=true pnpm dev
```

## Run the API

```bash
pnpm dev
```

Server starts at `http://localhost:3000`.

### Endpoints

**Health check**

```bash
curl http://localhost:3000/health
```

**Run the multi-agent workflow**

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Implement PROJ-456 on branch feature/proj-456"}'
```

**Direct Bedrock call**

```bash
curl -X POST http://localhost:3000/llm \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Say hello in one sentence."}'
```

## Agent flow (stub)

```
Router → Confluence → Internal → Standards → Coding → Testing
                              ↘ (fix loop, max 3) ↗
```

Other intents route to subsets of this graph (summarize ticket, internal query, update standards, fix tests).

## Next phases

See [docs/PLAN.md](./docs/PLAN.md) for the full roadmap. Phase 2 adds the Confluence MCP server.
