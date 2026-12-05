import { AsyncLocalStorage } from "async_hooks";
import { BaseCallbackHandler } from "@langchain/core/callbacks/base";
import type { LLMResult } from "@langchain/core/outputs";

export interface ModelTokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface TokenUsageTotals {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  byModel: Record<string, ModelTokenUsage>;
}

function normalizeModelName(rawModel?: unknown): string {
  if (typeof rawModel !== "string" || !rawModel.trim()) {
    return "unknown";
  }
  const lower = rawModel.trim().toLowerCase();
  if (lower.startsWith("gpt-5-nano")) return "gpt-5-nano";
  if (lower.startsWith("gpt-5.6-luna")) return "gpt-5.6-luna";
  return lower;
}

export class TokenUsageCallbackHandler extends BaseCallbackHandler {
  name = "TokenUsageCallbackHandler";
  private inputTokens = 0;
  private outputTokens = 0;
  private byModel: Record<string, ModelTokenUsage> = {};

  addTokens(input: number, output: number, modelName?: string) {
    const cleanIn = Number.isFinite(input) && input > 0 ? Math.floor(input) : 0;
    const cleanOut =
      Number.isFinite(output) && output > 0 ? Math.floor(output) : 0;
    if (cleanIn === 0 && cleanOut === 0) return;

    this.inputTokens += cleanIn;
    this.outputTokens += cleanOut;

    const key = normalizeModelName(modelName);
    const existing = this.byModel[key] ?? { inputTokens: 0, outputTokens: 0 };
    existing.inputTokens += cleanIn;
    existing.outputTokens += cleanOut;
    this.byModel[key] = existing;
  }

  override handleLLMEnd(output: LLMResult): void {
    let foundUsage = false;
    const llmModelName =
      (output.llmOutput as any)?.model_name ?? (output.llmOutput as any)?.model;

    // Prefer per-message usage_metadata when present (modern @langchain/openai)
    for (const generationList of output.generations ?? []) {
      for (const gen of generationList) {
        const msg = (gen as any)?.message;
        const msgModelName =
          msg?.response_metadata?.model_name ??
          msg?.response_metadata?.model ??
          llmModelName;
        const usageMeta =
          msg?.usage_metadata ?? msg?.kwargs?.usage_metadata ?? null;
        if (
          usageMeta &&
          (typeof usageMeta.input_tokens === "number" ||
            typeof usageMeta.output_tokens === "number")
        ) {
          this.addTokens(
            usageMeta.input_tokens ?? 0,
            usageMeta.output_tokens ?? 0,
            msgModelName,
          );
          foundUsage = true;
        }
      }
    }

    if (foundUsage) return;

    // Fallback to llmOutput.tokenUsage
    const tokenUsage =
      (output.llmOutput as any)?.tokenUsage ??
      (output.llmOutput as any)?.estimatedTokenUsage;
    if (tokenUsage) {
      const prompt = tokenUsage.promptTokens ?? tokenUsage.input_tokens ?? 0;
      const completion =
        tokenUsage.completionTokens ?? tokenUsage.output_tokens ?? 0;
      this.addTokens(prompt, completion, llmModelName);
    }
  }

  getTotals(): TokenUsageTotals {
    return {
      inputTokens: this.inputTokens,
      outputTokens: this.outputTokens,
      totalTokens: this.inputTokens + this.outputTokens,
      byModel: { ...this.byModel },
    };
  }
}

const tokenTrackerStorage = new AsyncLocalStorage<TokenUsageCallbackHandler>();

export function runWithTokenTracker<T>(
  tracker: TokenUsageCallbackHandler,
  fn: () => Promise<T>,
): Promise<T> {
  return tokenTrackerStorage.run(tracker, fn);
}

export function getActiveTokenTracker(): TokenUsageCallbackHandler | undefined {
  return tokenTrackerStorage.getStore();
}
