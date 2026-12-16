import { z } from 'zod';
import { dotnetGet } from './dotnet-client';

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

export type ClaimStage = keyof typeof CLAIM_STAGES;

export const CLAIM_STAGE_LABELS: Record<ClaimStage, string> = {
  All: 'ყველა',
  Open: 'გასახსნელი',
  Processed: 'დასამუშავებელი',
  Approved: 'დამტკიცებული',
  Transferred: 'გადაცემული',
  Deleted: 'დაბრუნებული',
  Disputed: 'სადავო',
  ToApprove: 'დასადასტურებელი',
  TransferredToLawyer: 'იურისტთან გადაცემული',
};

export const claimStageGlossary = Object.entries(CLAIM_STAGE_LABELS)
  .map(([stage, label]) => `${stage}=${label}`)
  .join(', ');

export const claimStageSchema = z.enum(Object.keys(CLAIM_STAGES) as [ClaimStage, ...ClaimStage[]]);

export interface ActiveManager {
  id: number;
  fullName: string;
}

export interface ClaimStatus {
  id: number;
  status: string;
}

export async function getActiveManagers(authorization: string): Promise<ActiveManager[]> {
  const managers = await dotnetGet<ActiveManager[]>('ReportedClaim/Api/GetActiveManagers', authorization);
  return (managers ?? []).map(({ id, fullName }) => ({ id, fullName }));
}

export async function getStatuses(stage: ClaimStage, authorization: string): Promise<ClaimStatus[]> {
  const data = await dotnetGet<{ items?: ClaimStatus[] }>(
    `ReportedClaim/Api/GetStatuses?stateId=${CLAIM_STAGES[stage]}`,
    authorization,
  );
  return (data?.items ?? []).map(({ id, status }) => ({ id, status }));
}
