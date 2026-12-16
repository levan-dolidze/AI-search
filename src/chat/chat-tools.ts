import { tool } from 'ai';
import { z } from 'zod';
import { claimStageSchema, getActiveManagers, getStatuses } from '../shared/claims-api';
import { DotnetApiError } from '../shared/dotnet-client';

export function createChatTools(authorization: string, onUnauthorized: () => void) {
  async function callDotnet<T>(request: () => Promise<T>): Promise<T> {
    try {
      return await request();
    } catch (error) {
      if (error instanceof DotnetApiError && error.status === 401) onUnauthorized();
      throw error;
    }
  }

  return {
    get_active_managers: tool({
      description: 'Lists active claim managers with their ids.',
      inputSchema: z.object({}),
      execute: () => callDotnet(() => getActiveManagers(authorization)),
    }),
    get_statuses: tool({
      description: 'Lists claim statuses with their ids for one claims page tab.',
      inputSchema: z.object({ stage: claimStageSchema }),
      execute: ({ stage }) => callDotnet(() => getStatuses(stage, authorization)),
    }),
  };
}
