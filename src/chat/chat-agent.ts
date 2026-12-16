import { anthropic } from '@ai-sdk/anthropic';
import { generateText, ModelMessage, stepCountIs } from 'ai';
import { config } from '../shared/config';
import { DotnetApiError } from '../shared/dotnet-client';
import { addAiSdkUsage, AiUsage, emptyUsage } from '../shared/usage';
import { chatSystemPrompt } from './chat-prompt';
import { createChatTools } from './chat-tools';

const MAX_STEPS = 5;

export async function askChat(
  messages: ModelMessage[],
  authorization: string,
): Promise<{ text: string; usage: AiUsage }> {
  let unauthorized = false;
  const result = await generateText({
    model: anthropic(config.chatModel),
    system: chatSystemPrompt(),
    messages,
    tools: createChatTools(authorization, () => (unauthorized = true)),
    stopWhen: stepCountIs(MAX_STEPS),
    providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } },
  });

  if (unauthorized) throw new DotnetApiError('.NET rejected the user token', 401);

  const usage = emptyUsage();
  for (const step of result.steps) {
    addAiSdkUsage(usage, step.usage, config.chatModel);
  }

  return { text: result.text, usage };
}
