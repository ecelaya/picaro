import OpenAI from "openai";
import { z } from "zod";
import type { Llm, TranscriptEntry } from "./engine";

// Única integración con el proveedor.

export const MAX_OUTPUT_TOKENS = 300;
const TIMEOUT_MS = 20_000;
/** Una petición y un reintento. */
export const MAX_ATTEMPTS = 2;

export class LlmError extends Error {
  /** El proveedor pudo procesar y cobrar la petición aunque no llegase la respuesta. */
  get maybeBilled() {
    return this.cause instanceof OpenAI.APIConnectionError;
  }
}

type InputItem = OpenAI.Responses.ResponseInputItem;

function toInput(entry: TranscriptEntry): InputItem[] {
  switch (entry.type) {
    case "user":
      return [{ role: "user", content: entry.prepared ?? entry.text }];
    case "model":
      return entry.raw as InputItem[];
    case "scripted":
      return [{ role: "assistant", content: entry.text }];
    case "tool":
      return [
        { type: "function_call_output", call_id: entry.callId, output: JSON.stringify(entry.output) },
      ];
  }
}

export function toParameters(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _, ...parameters } = z.toJSONSchema(schema);
  return parameters;
}

/** El modelo a veces devuelve varios mensajes seguidos, incluso repetidos. */
function joinMessages(output: OpenAI.Responses.ResponseOutputItem[]): string {
  const texts = output
    .filter((item) => item.type === "message")
    .map((item) => item.content.map((part) => (part.type === "output_text" ? part.text : "")).join("").trim());
  return [...new Set(texts)].filter(Boolean).join("\n");
}

let client: OpenAI | undefined;
const getClient = () => (client ??= new OpenAI({ timeout: TIMEOUT_MS, maxRetries: MAX_ATTEMPTS - 1 }));

export const callLlm: Llm = async ({ systemPrompt, temperature, maxOutputTokens, transcript, tools, output }) => {
  try {
    const response = await getClient().responses.create({
      model: process.env.LLM_MODEL || "gpt-6-luna",
      instructions: systemPrompt,
      temperature,
      input: transcript.flatMap(toInput),
      ...(tools.length > 0 && {
        tools: tools.map((tool) => ({
          type: "function" as const,
          name: tool.name,
          description: tool.description,
          parameters: toParameters(tool.schema),
          strict: true,
        })),
        parallel_tool_calls: false,
      }),
      ...(output && {
        text: {
          format: {
            type: "json_schema" as const,
            name: output.name,
            schema: toParameters(output.schema),
            strict: true,
          },
        },
      }),
      reasoning: { effort: "none" },
      max_output_tokens: maxOutputTokens ?? MAX_OUTPUT_TOKENS,
      store: false,
    });
    return {
      text: joinMessages(response.output),
      toolCalls: response.output
        .filter((item) => item.type === "function_call")
        .map((item) => ({ callId: item.call_id, name: item.name, args: item.arguments })),
      raw: response.output,
      model: response.model,
      usage: {
        inputTokens: response.usage?.input_tokens ?? 0,
        cachedTokens: response.usage?.input_tokens_details?.cached_tokens ?? 0,
        cacheWriteTokens: response.usage?.input_tokens_details?.cache_write_tokens ?? 0,
        outputTokens: response.usage?.output_tokens ?? 0,
      },
    };
  } catch (cause) {
    throw new LlmError("Fallo del proveedor", { cause });
  }
};

/** Moderación gratuita. Si no responde, el mensaje no llega al modelo. */
export async function isFlagged(text: string): Promise<boolean> {
  try {
    const { results } = await getClient().moderations.create({ model: "omni-moderation-latest", input: text });
    return results.some((result) => result.flagged);
  } catch (cause) {
    throw new LlmError("Fallo de la moderación", { cause });
  }
}
