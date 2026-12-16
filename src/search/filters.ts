import { z } from 'zod';
import { claimStageSchema } from '../shared/claims-api';

export const claimFiltersSchema = z.object({
  stage: claimStageSchema
    .optional()
    .describe('Claims page tab. All=ყველა, Open=გასახსნელი, Processed=დასამუშავებელი, Approved=დამტკიცებული, Transferred=გადაცემული, Deleted=დაბრუნებული, Disputed=სადავო'),
  statusIds: z.array(z.number().int()).optional().describe('Claim status ids, only from get_statuses'),
  managerIds: z.array(z.number().int()).optional().describe('Manager ids, only from get_active_managers'),
  dateFrom: z.string().optional().describe('Claim date from, YYYY-MM-DD'),
  dateTo: z.string().optional().describe('Claim date to, YYYY-MM-DD'),
  searchText: z.string().optional().describe('Only an exact claim number, car plate, personal id or person name. Never the whole request.'),
});

export type ClaimFilters = z.infer<typeof claimFiltersSchema>;
