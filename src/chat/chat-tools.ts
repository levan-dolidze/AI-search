import { tool } from 'ai';
import { z } from 'zod';
import { claimStageSchema, getActiveManagers, getStatuses } from '../shared/claims-api';

export function createChatTools(authorization: string) {
  return {
    get_active_managers: tool({
      description: 'Lists active claim managers with their ids.',
      inputSchema: z.object({}),
      execute: () => getActiveManagers(authorization),
    }),
    get_statuses: tool({
      description: 'Lists claim statuses with their ids for one claims page tab.',
      inputSchema: z.object({ stage: claimStageSchema }),
      execute: ({ stage }) => getStatuses(stage, authorization),
    }),
  };
}
