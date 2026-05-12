import { zodToJsonSchema } from "./zod-to-json-schema";
import { AnalysisSchema, type Analysis } from "./schema";
import { ANALYZER_SYSTEM_PROMPT } from "./prompt";
import { anthropic, ANALYZER_MODEL } from "@/lib/anthropic";

export type AnalyzeResult = {
  analysis: Analysis;
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_read_input_tokens: number;
    cache_creation_input_tokens: number;
  };
  model: string;
};

export async function analyzeTranscript(opts: {
  transcript: string;
  callContext?: {
    leadName?: string;
    company?: string;
    callTitle?: string;
    durationSeconds?: number;
  };
}): Promise<AnalyzeResult> {
  const { transcript, callContext } = opts;

  if (!transcript || transcript.trim().length < 100) {
    throw new Error("Transcript muito curto ou vazio (minimo ~100 caracteres).");
  }

  const userContextBlock = callContext
    ? [
        callContext.callTitle && `Titulo: ${callContext.callTitle}`,
        callContext.leadName && `Lead: ${callContext.leadName}`,
        callContext.company && `Empresa: ${callContext.company}`,
        callContext.durationSeconds &&
          `Duracao: ${Math.round(callContext.durationSeconds / 60)} min`,
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const schema = zodToJsonSchema(AnalysisSchema);

  // Estrutura para maximizar cache hit:
  // - system prompt estavel (cacheado)
  // - schema estavel (parte do system block)
  // - transcript variavel no user message
  const response = await anthropic.messages.create({
    model: ANALYZER_MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: ANALYZER_SYSTEM_PROMPT,
      },
      {
        type: "text",
        text: `SCHEMA DE SAIDA (siga estritamente):\n${JSON.stringify(schema, null, 2)}`,
        cache_control: { type: "ephemeral" },
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema,
      },
      effort: "high",
    },
    messages: [
      {
        role: "user",
        content: [
          ...(userContextBlock
            ? [{ type: "text" as const, text: `CONTEXTO DA CALL:\n${userContextBlock}` }]
            : []),
          {
            type: "text" as const,
            text: `TRANSCRIPT DA REUNIAO:\n\n${transcript}\n\nAnalise esta call seguindo o framework e o schema. Retorne apenas o JSON.`,
          },
        ],
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Resposta sem bloco de texto.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(textBlock.text);
  } catch (err) {
    throw new Error(
      `Falha ao parsear JSON da analise: ${(err as Error).message}\nRecebido: ${textBlock.text.slice(0, 500)}`,
    );
  }

  const validation = AnalysisSchema.safeParse(parsed);
  if (!validation.success) {
    throw new Error(
      `Analise nao bate com o schema: ${validation.error.errors
        .map((e) => `${e.path.join(".")}: ${e.message}`)
        .join("; ")}`,
    );
  }

  return {
    analysis: validation.data,
    usage: {
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
      cache_read_input_tokens: response.usage.cache_read_input_tokens ?? 0,
      cache_creation_input_tokens: response.usage.cache_creation_input_tokens ?? 0,
    },
    model: response.model,
  };
}
