import { z } from "zod";

const envSchema = z.object({
  AWS_REGION: z.string().default("us-east-1"),
  BEDROCK_MODEL_ID: z
    .string()
    .default("anthropic.claude-3-haiku-20240307-v1:0"),
  BEDROCK_ROUTER_MODEL_ID: z
    .string()
    .default("anthropic.claude-3-haiku-20240307-v1:0"),
  MOCK_BEDROCK: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  LANGCHAIN_TRACING_V2: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  LANGCHAIN_API_KEY: z.string().optional(),
  LANGCHAIN_PROJECT: z.string().default("delivery-agents"),
  PORT: z.coerce.number().default(3000),
  CONFLUENCE_BASE_URL: z.string().url().optional(),
  CONFLUENCE_EMAIL: z.string().optional(),
  CONFLUENCE_API_TOKEN: z.string().optional(),
  CONFLUENCE_SPACE_KEY: z.string().default("ENG"),
  MOCK_CONFLUENCE: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  INTERNAL_KB_ID: z.string().optional(),
  INTERNAL_KB_TOP_K: z.coerce.number().default(5),
  MOCK_INTERNAL_RAG: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | undefined;

export function loadEnv(
  overrides: Record<string, string | undefined> = {},
): Env {
  const merged = { ...process.env, ...overrides };
  cachedEnv = envSchema.parse(merged);
  return cachedEnv;
}

export function getEnv(): Env {
  if (!cachedEnv) {
    return loadEnv();
  }
  return cachedEnv;
}

export function configureLangSmith(env: Env = getEnv()): void {
  if (env.LANGCHAIN_TRACING_V2) {
    process.env.LANGCHAIN_TRACING_V2 = "true";
    process.env.LANGCHAIN_PROJECT = env.LANGCHAIN_PROJECT;
    if (env.LANGCHAIN_API_KEY) {
      process.env.LANGCHAIN_API_KEY = env.LANGCHAIN_API_KEY;
    }
  }
}
