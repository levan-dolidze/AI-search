import { betaZodTool } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { dotnetGet } from './dotnet-client';
import { CLAIM_STAGES, ClaimFilters, claimFiltersSchema } from './filters';

interface ActiveManager {
  id: number;
  fullName: string;
}

interface StatusItem {
  id: number;
  status: string;
}

export function createSearchTools(
  authorization: string,
  onFilters: (filters: ClaimFilters) => void,
  onOutOfScope: () => void,
) {
  const getActiveManagers = betaZodTool({
    name: 'get_active_managers',
    description: 'Lists active claim managers with their ids. Use it to turn a manager name into managerIds.',
    inputSchema: z.object({}),
    run: async () => {
      const managers = await dotnetGet<ActiveManager[]>('ReportedClaim/Api/GetActiveManagers', authorization);
      return JSON.stringify((managers ?? []).map(({ id, fullName }) => ({ id, fullName })));
    },
  });

  const getStatuses = betaZodTool({
    name: 'get_statuses',
    description: 'Lists claim statuses with their ids for one claims page tab. Use it to turn a status name into statusIds.',
    inputSchema: z.object({
      stage: z.enum(Object.keys(CLAIM_STAGES) as [keyof typeof CLAIM_STAGES, ...(keyof typeof CLAIM_STAGES)[]]),
    }),
    run: async ({ stage }) => {
      const data = await dotnetGet<{ items?: StatusItem[] }>(
        `ReportedClaim/Api/GetStatuses?stateId=${CLAIM_STAGES[stage]}`,
        authorization,
      );
      return JSON.stringify((data?.items ?? []).map(({ id, status }) => ({ id, status })));
    },
  });

  const applyFilters = betaZodTool({
    name: 'apply_filters',
    description: 'Applies the final filters to the claims table. Call it exactly once, as the last step.',
    inputSchema: claimFiltersSchema,
    run: async (filters) => {
      onFilters(filters);
      return 'Filters applied.';
    },
  });

  const outOfScope = betaZodTool({
    name: 'out_of_scope',
    description: 'Call instead of apply_filters when the request is not about finding insurance claims (small talk, questions, other topics).',
    inputSchema: z.object({}),
    run: async () => {
      onOutOfScope();
      return 'Noted.';
    },
  });

  return [getActiveManagers, getStatuses, applyFilters, outOfScope];
}
