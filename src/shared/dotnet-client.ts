import { createHash } from 'node:crypto';
import { config } from './config';

interface ApiResponse<T> {
  code: number;
  message?: string;
  data?: T;
}

export class DotnetApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function gatewaySignature(): string {
  const date = new Date().toISOString().slice(0, 10);
  const signature = createHash('sha256')
    .update(`${config.gatewayUsername}${config.gatewayPassword}${date}`)
    .digest('hex');
  return `ver=2.0;signature=${signature}`;
}

export async function dotnetGet<T>(path: string, authorization: string): Promise<T | undefined> {
  const response = await fetch(`${config.dotnetApiUrl}${path}`, {
    headers: { Authorization: authorization, tbcinsauth: gatewaySignature() },
  });
  if (!response.ok) throw new DotnetApiError(`.NET ${path} returned ${response.status}`, response.status);

  const body = (await response.json()) as ApiResponse<T>;
  if (body.code !== 1) throw new DotnetApiError(body.message ?? `.NET ${path} failed`, 502);
  return body.data;
}
