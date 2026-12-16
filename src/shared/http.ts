import type { Request, Response } from 'express';
import { DotnetApiError } from './dotnet-client';

export function authorizationOf(req: Request, res: Response): string | undefined {
  const authorization = req.header('authorization');
  if (!authorization) res.status(401).json({ code: 0, message: 'Unauthorized' });
  return authorization;
}

export function sendAiError(res: Response, error: unknown, message: string): void {
  if (error instanceof DotnetApiError && error.status === 401) {
    res.status(401).json({ code: 0, message: 'Unauthorized' });
    return;
  }
  console.error(error);
  res.status(500).json({ code: 0, message });
}
