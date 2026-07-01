import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";
import type {
  AgentName,
  CodeChange,
  InternalResourceResult,
  TestResults,
  Ticket,
  UserIntent,
} from "@delivery-agents/core";

export const DeliveryStateAnnotation = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  userIntent: Annotation<UserIntent>({
    reducer: (_, next) => next,
    default: () => "unknown" as UserIntent,
  }),
  ticket: Annotation<Ticket | null>({
    reducer: (_, next) => next,
    default: () => null,
  }),
  internalContext: Annotation<InternalResourceResult[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  codingStandards: Annotation<Array<{ content: string; source: string }>>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  repoRef: Annotation<string>({
    reducer: (_, next) => next,
    default: () => "",
  }),
  codePlan: Annotation<Record<string, unknown> | null>({
    reducer: (_, next) => next,
    default: () => null,
  }),
  codeChanges: Annotation<CodeChange[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
  testResults: Annotation<TestResults | null>({
    reducer: (_, next) => next,
    default: () => null,
  }),
  testFixIterations: Annotation<number>({
    reducer: (_, next) => next,
    default: () => 0,
  }),
  finalReport: Annotation<string>({
    reducer: (_, next) => next,
    default: () => "",
  }),
  nextAgent: Annotation<AgentName | "end">({
    reducer: (_, next) => next,
    default: () => "router",
  }),
});

export type DeliveryState = typeof DeliveryStateAnnotation.State;

export type DeliveryGraphUpdate = typeof DeliveryStateAnnotation.Update;
