import { z } from 'zod';

export const CLAIM_STAGES = {
  All: 10000,
  Open: 10001,
  Processed: 10002,
  Approved: 10003,
  Transferred: 10004,
  Deleted: 10006,
  Disputed: 10007,
  ToApprove: 10008,
  TransferredToLawyer: 10009,
} as const;

export const claimFiltersSchema = z.object({
  stage: z
    .enum(Object.keys(CLAIM_STAGES) as [keyof typeof CLAIM_STAGES, ...(keyof typeof CLAIM_STAGES)[]])
    .optional()
    .describe('Claims page tab. All=ყველა, Open=გასახსნელი, Processed=დასამუშავებელი, Approved=დამტკიცებული, Transferred=გადაცემული, Deleted=დაბრუნებული, Disputed=სადავო'),
  statusIds: z.array(z.number().int()).optional().describe('Claim status ids, only from get_statuses'),
  managerIds: z.array(z.number().int()).optional().describe('Manager ids, only from get_active_managers'),
  dateFrom: z.string().optional().describe('Claim date from, YYYY-MM-DD'),
  dateTo: z.string().optional().describe('Claim date to, YYYY-MM-DD'),
  searchText: z.string().optional().describe('Only an exact claim number, car plate, personal id or person name. Never the whole request.'),
});

export type ClaimFilters = z.infer<typeof claimFiltersSchema>;
