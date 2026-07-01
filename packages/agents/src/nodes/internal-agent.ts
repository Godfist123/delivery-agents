import { AIMessage } from "@langchain/core/messages";
import { getEnv } from "@delivery-agents/core";
import type { DeliveryGraphUpdate, DeliveryState } from "../graph/state.js";
import { buildInternalQuery } from "../rag/build-query.js";
import { retrieveInternalResources } from "../rag/retrieve-internal.js";

export async function internalNode(
  state: DeliveryState,
): Promise<DeliveryGraphUpdate> {
  const env = getEnv();
  const query = buildInternalQuery(state);
  const result = await retrieveInternalResources(query);
  const internalContext = [result];

  const mode =
    env.MOCK_INTERNAL_RAG || !env.INTERNAL_KB_ID ? "mock" : "bedrock-kb";

  return {
    internalContext,
    messages: [
      new AIMessage(
        `[internal] retrieved ${result.sources.length} source(s) (${mode}, confidence=${result.confidence})`,
      ),
    ],
    nextAgent: state.userIntent === "internal_query" ? "end" : "standards",
  };
}
