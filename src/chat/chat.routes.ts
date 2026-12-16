import { Router } from 'express';
import { z } from 'zod';
import { authorizationOf, sendAiError } from '../shared/http';
import { createRateLimiter } from '../shared/rate-limit';
import { formatUsage } from '../shared/usage';
import { askChat } from './chat-agent';

const MAX_MESSAGE_LENGTH = 300;
const MAX_HISTORY = 20;
const isRateLimited = createRateLimiter(5, 60_000);

const chatRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1) }))
    .min(1)
    .refine((messages) => messages[messages.length - 1].role === 'user'),
});

export const chatRouter = Router();

chatRouter.post('/', async (req, res) => {
  const authorization = authorizationOf(req, res);
  if (!authorization) return;

  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.json({ code: 0, message: 'დაწერე კითხვა' });
    return;
  }

  const messages = parsed.data.messages.slice(-MAX_HISTORY);
  const question = messages[messages.length - 1].content;
  if (question.length > MAX_MESSAGE_LENGTH) {
    res.json({ code: 0, message: `კითხვა მაქსიმუმ ${MAX_MESSAGE_LENGTH} სიმბოლო უნდა იყოს` });
    return;
  }
  if (isRateLimited(authorization)) {
    res.json({ code: 0, message: 'ერთ წუთში მაქსიმუმ 5 კითხვაა შესაძლებელი. სცადე ცოტა ხანში' });
    return;
  }

  try {
    const { text, usage } = await askChat(messages, authorization);
    console.log(`[ai-chat] "${question}" | ${formatUsage(usage)}`);
    res.json({ code: 1, message: '', data: { text } });
  } catch (error) {
    sendAiError(res, error, 'AI ჩატმა ვერ უპასუხა');
  }
});
