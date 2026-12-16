import { betaZodTool } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { claimStageSchema, getActiveManagers, getStatuses } from '../shared/claims-api';
import { ClaimFilters, claimFiltersSchema } from './filters';

export function createSearchTools(
  authorization: string,
  onFilters: (filters: ClaimFilters) => void,
  onOutOfScope: () => void,
) {
  const activeManagers = betaZodTool({
    name: 'get_active_managers',
    description: 'Lists active claim managers with their ids. Use it to turn a manager name into managerIds.',
    inputSchema: z.object({}),
    run: async () => JSON.stringify(await getActiveManagers(authorization)),
  });

  const statuses = betaZodTool({
    name: 'get_statuses',
    description: 'Lists claim statuses with their ids for one claims page tab. Use it to turn a status name into statusIds.',
    inputSchema: z.object({ stage: claimStageSchema }),
    run: async ({ stage }) => JSON.stringify(await getStatuses(stage, authorization)),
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

  return [activeManagers, statuses, applyFilters, outOfScope];
}
