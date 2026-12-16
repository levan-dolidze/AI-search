import type Anthropic from '@anthropic-ai/sdk';
import type { LanguageModelUsage } from 'ai';

const PRICES_PER_MTOK: Record<string, { input: number; output: number }> = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-opus-5-5': { input: 4, output: 20 },
};
const CACHE_WRITE_MULTIPLIER = 1.25;
const CACHE_READ_MULTIPLIER = 0.1;

export interface AiUsage {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  costUsd: number;
}

interface CallTokens {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
}

export function emptyUsage(): AiUsage {
  return { calls: 0, inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, costUsd: 0 };
}

function addCall(total: AiUsage, tokens: CallTokens, model: string): void {
  const price = PRICES_PER_MTOK[model] ?? PRICES_PER_MTOK['claude-haiku-5-5'];

  total.calls += 1;
  total.inputTokens += tokens.input;
  total.outputTokens += tokens.output;
  total.cacheWriteTokens += tokens.cacheWrite;
  total.cacheReadTokens += tokens.cacheRead;
  total.costUsd +=
    (tokens.input * price.input +
      tokens.cacheWrite * price.input * CACHE_WRITE_MULTIPLIER +
      tokens.cacheRead * price.input * CACHE_READ_MULTIPLIER +
      tokens.output * price.output) /
    1_000_000;
}

export function addAnthropicUsage(total: AiUsage, usage: Anthropic.Beta.Messages.BetaUsage, model: string): void {
  addCall(
    total,
    {
      input: usage.input_tokens,
      output: usage.output_tokens,
      cacheWrite: usage.cache_creation_input_tokens ?? 0,
      cacheRead: usage.cache_read_input_tokens ?? 0,
    },
    model,
  );
}

export function addAiSdkUsage(total: AiUsage, usage: LanguageModelUsage, model: string): void {
  addCall(
    total,
    {
      input: usage.inputTokenDetails.noCacheTokens ?? usage.inputTokens ?? 0,
      output: usage.outputTokens ?? 0,
      cacheWrite: usage.inputTokenDetails.cacheWriteTokens ?? 0,
      cacheRead: usage.inputTokenDetails.cacheReadTokens ?? 0,
    },
    model,
  );
}

export function mergeUsage(total: AiUsage, usage: AiUsage): void {
  total.calls += usage.calls;
  total.inputTokens += usage.inputTokens;
  total.outputTokens += usage.outputTokens;
  total.cacheWriteTokens += usage.cacheWriteTokens;
  total.cacheReadTokens += usage.cacheReadTokens;
  total.costUsd += usage.costUsd;
}

export function formatUsage(usage: AiUsage): string {
  return `calls=${usage.calls} in=${usage.inputTokens} cacheWrite=${usage.cacheWriteTokens} cacheRead=${usage.cacheReadTokens} out=${usage.outputTokens} cost=$${usage.costUsd.toFixed(6)}`;
}
