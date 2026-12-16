import { Router } from 'express';
import { authorizationOf, sendAiError } from '../shared/http';
import { createRateLimiter } from '../shared/rate-limit';
import { formatUsage } from '../shared/usage';
import { findClaimFilters, SearchResult } from './search-agent';

const MAX_TEXT_LENGTH = 300;
const isRateLimited = createRateLimiter(5, 60_000);

const SEARCH_MESSAGES: Record<SearchResult['kind'], string> = {
  filters: '',
  out_of_scope: 'მე მხოლოდ სადაზღვევო შემთხვევების ძებნაში შემიძლია დაგეხმარო. მაგ: „წინა თვის დასრულებული შემთხვევები“',
  not_understood: 'ვერ გავიგე, რას ეძებ. სცადე სხვანაირად, მაგ: „მაია კალანდარიშვილის დასრულებული შემთხვევები“',
};

export const searchRouter = Router();

searchRouter.post('/', async (req, res) => {
  const authorization = authorizationOf(req, res);
  if (!authorization) return;

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    res.json({ code: 0, message: 'დაწერე, რა გინდა ნახო' });
    return;
  }
  if (text.length > MAX_TEXT_LENGTH) {
    res.json({ code: 0, message: `ტექსტი მაქსიმუმ ${MAX_TEXT_LENGTH} სიმბოლო უნდა იყოს` });
    return;
  }
  if (isRateLimited(authorization)) {
    res.json({ code: 0, message: 'ერთ წუთში მაქსიმუმ 5 AI ძებნაა შესაძლებელი. სცადე ცოტა ხანში' });
    return;
  }

  try {
    const { result, usage } = await findClaimFilters(text, authorization);
    console.log(`[ai-search] "${text}" -> ${JSON.stringify(result)} | ${formatUsage(usage)}`);
    res.json({ code: 1, message: SEARCH_MESSAGES[result.kind], data: result.kind === 'filters' ? result.filters : null });
  } catch (error) {
    sendAiError(res, error, 'AI ძებნა ვერ შესრულდა');
  }
});
