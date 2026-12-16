import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dotnetGet } from '../src/shared/dotnet-client';
import { ClaimStage } from '../src/shared/claims-api';
import { ClaimFilters } from '../src/search/filters';
import { findClaimFilters, SearchResult } from '../src/search/search-agent';
import { emptyUsage, formatUsage, mergeUsage, AiUsage } from '../src/shared/usage';

interface EvalCase {
  text: string;
  expect: {
    kind?: SearchResult['kind'];
    stage?: ClaimStage;
    managerNames?: string[];
    managerIds?: number[];
    statusIds?: number[];
    dateFrom?: string;
    dateTo?: string;
    searchText?: string;
  };
}

const authorization = process.env.EVAL_AUTHORIZATION;
if (!authorization) {
  console.error('Set EVAL_AUTHORIZATION in .env (Bearer token of a CRM user).');
  process.exit(1);
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function dateTokens(): Record<string, string> {
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = (offset: number) => new Date(today.getTime() + offset * 86_400_000);
  const mondayOffset = (today.getUTCDay() + 6) % 7;
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();

  return {
    TODAY: isoDate(today),
    YESTERDAY: isoDate(day(-1)),
    THIS_WEEK_START: isoDate(day(-mondayOffset)),
    LAST_WEEK_START: isoDate(day(-mondayOffset - 7)),
    LAST_WEEK_END: isoDate(day(-mondayOffset - 1)),
    THIS_MONTH_START: isoDate(new Date(Date.UTC(year, month, 1))),
    LAST_MONTH_START: isoDate(new Date(Date.UTC(year, month - 1, 1))),
    LAST_MONTH_END: isoDate(new Date(Date.UTC(year, month, 0))),
  };
}

async function managerIdsByName(names: string[]): Promise<number[]> {
  const managers = (await dotnetGet<{ id: number; fullName: string }[]>('ReportedClaim/Api/GetActiveManagers', authorization!)) ?? [];
  return names.map((name) => {
    const manager = managers.find((m) => m.fullName.includes(name));
    if (!manager) throw new Error(`Manager "${name}" not found`);
    return manager.id;
  });
}

async function expectedFilters(expect: EvalCase['expect'], tokens: Record<string, string>): Promise<ClaimFilters> {
  const filters: ClaimFilters = {};
  if (expect.stage) filters.stage = expect.stage;
  if (expect.statusIds) filters.statusIds = expect.statusIds;
  if (expect.managerIds) filters.managerIds = expect.managerIds;
  if (expect.managerNames) filters.managerIds = await managerIdsByName(expect.managerNames);
  if (expect.dateFrom) filters.dateFrom = tokens[expect.dateFrom] ?? expect.dateFrom;
  if (expect.dateTo) filters.dateTo = tokens[expect.dateTo] ?? expect.dateTo;
  if (expect.searchText) filters.searchText = expect.searchText;
  return filters;
}

function normalize(filters: ClaimFilters): Record<string, unknown> {
  const entries = Object.entries(filters)
    .filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0))
    .map(([key, value]) => [key, Array.isArray(value) ? [...value].sort() : typeof value === 'string' ? value.trim().toLowerCase() : value]);
  return Object.fromEntries(entries.sort(([a], [b]) => String(a).localeCompare(String(b))));
}

async function runCase(evalCase: EvalCase, tokens: Record<string, string>, total: AiUsage): Promise<string | null> {
  const { result, usage } = await findClaimFilters(evalCase.text, authorization!);
  mergeUsage(total, usage);

  const expectedKind = evalCase.expect.kind ?? 'filters';
  if (result.kind !== expectedKind) return `kind: expected ${expectedKind}, got ${JSON.stringify(result)}`;
  if (result.kind !== 'filters') return null;

  const expected = JSON.stringify(normalize(await expectedFilters(evalCase.expect, tokens)));
  const actual = JSON.stringify(normalize(result.filters));
  return expected === actual ? null : `expected ${expected}\n      got      ${actual}`;
}

async function main(): Promise<void> {
  const cases: EvalCase[] = JSON.parse(readFileSync(join(__dirname, 'cases.json'), 'utf8'));
  const tokens = dateTokens();
  const total = emptyUsage();
  let passed = 0;

  for (const evalCase of cases) {
    try {
      const failure = await runCase(evalCase, tokens, total);
      if (failure) {
        console.log(`FAIL  ${evalCase.text}\n      ${failure}`);
      } else {
        passed += 1;
        console.log(`PASS  ${evalCase.text}`);
      }
    } catch (error) {
      console.log(`ERROR ${evalCase.text}\n      ${(error as Error).message}`);
    }
  }

  console.log(`\n${passed}/${cases.length} passed | ${formatUsage(total)}`);
  process.exit(passed === cases.length ? 0 : 1);
}

main();
