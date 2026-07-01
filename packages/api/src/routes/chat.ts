import { Hono } from "hono";
import {
  formatWorkflowResponse,
  invokeBedrock,
  runDeliveryWorkflow,
} from "@delivery-agents/agents";

export const chatRoutes = new Hono();

chatRoutes.get("/health", (c) => {
  return c.json({ status: "ok" });
});

chatRoutes.post("/chat", async (c) => {
  const body = await c.req.json<{ message?: string }>();
  const message = body.message?.trim();

  if (!message) {
    return c.json({ error: "message is required" }, 400);
  }

  const state = await runDeliveryWorkflow(message);
  const reply = formatWorkflowResponse(state);

  return c.json({
    reply,
    intent: state.userIntent,
    ticket: state.ticket,
    testResults: state.testResults,
    agentTrace: state.messages.map((entry) => String(entry.content)),
  });
});

chatRoutes.post("/llm", async (c) => {
  const body = await c.req.json<{ prompt?: string; system?: string }>();
  const prompt = body.prompt?.trim();

  if (!prompt) {
    return c.json({ error: "prompt is required" }, 400);
  }

  const response = await invokeBedrock(
    body.system ?? "You are a helpful assistant.",
    prompt,
  );

  return c.json({ response });
});
