import cors from 'cors';
import express from 'express';
import { config } from './config';
import { DotnetApiError } from './dotnet-client';
import { isRateLimited } from './rate-limit';
import { findClaimFilters, SearchResult } from './search-agent';
import { formatUsage } from './usage';

const MAX_TEXT_LENGTH = 300;

const SEARCH_MESSAGES: Record<SearchResult['kind'], string> = {
  filters: '',
  out_of_scope: 'მე მხოლოდ სადაზღვევო შემთხვევების ძებნაში შემიძლია დაგეხმარო. მაგ: „წინა თვის დასრულებული შემთხვევები“',
  not_understood: 'ვერ გავიგე, რას ეძებ. სცადე სხვანაირად, მაგ: „მაია კალანდარიშვილის დასრულებული შემთხვევები“',
};

const app = express();
app.use(cors({ origin: config.allowedOrigin }));
app.use(express.json());

app.post('/ai/search', async (req, res) => {
  const authorization = req.header('authorization');
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

  if (!authorization) {
    res.status(401).json({ code: 0, message: 'Unauthorized' });
    return;
  }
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
    if (error instanceof DotnetApiError && error.status === 401) {
      res.status(401).json({ code: 0, message: 'Unauthorized' });
      return;
    }
    console.error(error);
    res.status(500).json({ code: 0, message: 'AI ძებნა ვერ შესრულდა' });
  }
});

app.listen(config.port, () => console.log(`ai-search listening on http://localhost:${config.port}`));
