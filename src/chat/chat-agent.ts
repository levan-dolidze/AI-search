import { anthropic } from '@ai-sdk/anthropic';
import { generateText, ModelMessage, stepCountIs } from 'ai';
import { config } from '../shared/config';
import { addAiSdkUsage, AiUsage, emptyUsage } from '../shared/usage';
import { createChatTools } from './chat-tools';

const MAX_STEPS = 5;

function systemPrompt(): string {
  const today = new Date().toISOString().slice(0, 10);
  return `You are an assistant for users of an insurance claims CRM (სადაზღვევო ზარალები / შემთხვევები). Answer in Georgian, briefly.
Today is ${today}.
Use the tools to look up managers and claim statuses; never invent ids or numbers.
If a question is not about insurance claims, politely say you can only help with claims.`;
}

export async function askChat(
  messages: ModelMessage[],
  authorization: string,
): Promise<{ text: string; usage: AiUsage }> {
  const result = await generateText({
    model: anthropic(config.chatModel),
    system: systemPrompt(),
    messages,
    tools: createChatTools(authorization),
    stopWhen: stepCountIs(MAX_STEPS),
    providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } },
  });

  const usage = emptyUsage();
  for (const step of result.steps) {
    addAiSdkUsage(usage, step.usage, config.chatModel);
  }

  return { text: result.text, usage };
}
