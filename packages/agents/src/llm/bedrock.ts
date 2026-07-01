import { ChatBedrockConverse } from "@langchain/aws";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getEnv } from "@delivery-agents/core";

export function createBedrockModel(modelId?: string, maxTokens = 4096) {
  const env = getEnv();
  return new ChatBedrockConverse({
    model: modelId ?? env.BEDROCK_MODEL_ID,
    region: env.AWS_REGION,
    maxTokens,
    temperature: 0.2,
  });
}

export async function invokeBedrock(
  systemPrompt: string,
  userPrompt: string,
  modelId?: string,
): Promise<string> {
  const env = getEnv();

  if (env.MOCK_BEDROCK) {
    return `[mock-bedrock] ${userPrompt.slice(0, 200)}`;
  }

  const model = createBedrockModel(modelId);
  const response = await model.invoke([
    new SystemMessage(systemPrompt),
    new HumanMessage(userPrompt),
  ]);

  const content = response.content;
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") {
          return part;
        }
        if ("text" in part && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join("");
  }

  return String(content);
}
