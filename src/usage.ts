import type Anthropic from '@anthropic-ai/sdk';

const PRICES_PER_MTOK: Record<string, { input: number; output: number }> = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-opus-5-5': { input: 4, output: 20 },
};
const CACHE_WRITE_MULTIPLIER = 1.25;
const CACHE_READ_MULTIPLIER = 0.1;

export interface SearchUsage {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  costUsd: number;
}

export function emptyUsage(): SearchUsage {
  return { calls: 0, inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, costUsd: 0 };
}

export function addUsage(total: SearchUsage, usage: Anthropic.Beta.Messages.BetaUsage, model: string): void {
  const price = PRICES_PER_MTOK[model] ?? PRICES_PER_MTOK['claude-haiku-5-5'];
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;

  total.calls += 1;
  total.inputTokens += usage.input_tokens;
  total.outputTokens += usage.output_tokens;
  total.cacheWriteTokens += cacheWrite;
  total.cacheReadTokens += cacheRead;
  total.costUsd +=
    (usage.input_tokens * price.input +
      cacheWrite * price.input * CACHE_WRITE_MULTIPLIER +
      cacheRead * price.input * CACHE_READ_MULTIPLIER +
      usage.output_tokens * price.output) /
    1_000_000;
}

export function mergeUsage(total: SearchUsage, usage: SearchUsage): void {
  total.calls += usage.calls;
  total.inputTokens += usage.inputTokens;
  total.outputTokens += usage.outputTokens;
  total.cacheWriteTokens += usage.cacheWriteTokens;
  total.cacheReadTokens += usage.cacheReadTokens;
  total.costUsd += usage.costUsd;
}

export function formatUsage(usage: SearchUsage): string {
  return `calls=${usage.calls} in=${usage.inputTokens} cacheWrite=${usage.cacheWriteTokens} cacheRead=${usage.cacheReadTokens} out=${usage.outputTokens} cost=$${usage.costUsd.toFixed(6)}`;
}
