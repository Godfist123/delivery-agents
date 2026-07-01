import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { configureLangSmith, loadEnv } from "@delivery-agents/core";
import { chatRoutes } from "./routes/chat.js";

const env = loadEnv();
configureLangSmith(env);

const app = new Hono();

app.get("/", (c) => {
  return c.json({
    name: "delivery-agents",
    phase: "0-1",
    endpoints: ["/health", "/chat", "/llm"],
  });
});

app.route("/", chatRoutes);

serve(
  {
    fetch: app.fetch,
    port: env.PORT,
  },
  (info) => {
    console.log(`delivery-agents API listening on http://localhost:${info.port}`);
  },
);
