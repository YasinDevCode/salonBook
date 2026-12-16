import type { Request, Response } from 'express';
import app from '../server.ts';

export default function handler(req: Request, res: Response): void {
  const requestUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const route = requestUrl.searchParams.get('__route');

  if (route !== null) {
    requestUrl.searchParams.delete('__route');
    const query = requestUrl.searchParams.toString();
    req.url = `/api/${route}${query ? `?${query}` : ''}`;
  }

  app(req, res);
}
