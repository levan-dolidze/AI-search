import Anthropic from '@anthropic-ai/sdk';
import { config } from '../shared/config';
import { addAnthropicUsage, AiUsage, emptyUsage } from '../shared/usage';
import { ClaimFilters } from './filters';
import { createSearchTools } from './search-tools';

export type SearchResult =
  | { kind: 'filters'; filters: ClaimFilters }
  | { kind: 'out_of_scope' }
  | { kind: 'not_understood' };

const client = new Anthropic();

function systemPrompt(): string {
  const today = new Date().toISOString().slice(0, 10);
  return `You turn a Georgian request from an insurance claims CRM user into filters for the claims table.
Today is ${today}. Weeks start on Monday.
Resolve manager names with get_active_managers and status names with get_statuses; never invent ids.
Leave out any filter the request does not mention.
Questions about claims, such as how many claims match ("რამდენი"), are searches too: apply the matching filters, the table shows the count.
Requests to export or download claims ("ექსპორტი", "გადმოწერა", "Excel") are searches too: apply the filters for the claims to export.
"დამტკიცებული" (approved) means the Approved stage. Dates always filter by the claim date.
If the request is not about claims at all, call out_of_scope and nothing else.
Otherwise finish by calling apply_filters exactly once. Do not write any other text.`;
}

export async function findClaimFilters(
  text: string,
  authorization: string,
): Promise<{ result: SearchResult; usage: AiUsage }> {
  let result: SearchResult = { kind: 'not_understood' };
  const usage = emptyUsage();
  const tools = createSearchTools(
    authorization,
    (filters) => (result = { kind: 'filters', filters }),
    () => (result = { kind: 'out_of_scope' }),
  );

  const runner = client.beta.messages.toolRunner({
    model: config.searchModel,
    max_tokens: 4000,
    max_iterations: 6,
    system: [{ type: 'text', text: systemPrompt(), cache_control: { type: 'ephemeral' } }],
    tools,
    messages: [{ role: 'user', content: text }],
  });

  for await (const message of runner) {
    addAnthropicUsage(usage, message.usage, config.searchModel);
  }

  return { result, usage };
}
