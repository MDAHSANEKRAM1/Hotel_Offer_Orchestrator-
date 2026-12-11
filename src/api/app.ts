import { randomUUID } from 'node:crypto';
import { ApplicationFailure, Client, Connection, WorkflowFailedError } from '@temporalio/client';
import express, { type ErrorRequestHandler } from 'express';
import type Redis from 'ioredis';
import { config } from '../config';
import { errorMessage, logger } from '../logger';
import { supplierRouter } from '../suppliers/router';
import type { hotelSearchWorkflow } from '../temporal/workflows';
import { getHealth } from './health';
import { parseSearchQuery } from './validate';

/** Walks the cause chain to find the failure type the workflow raised. */
function failureType(err: unknown): string | undefined {
  for (let e = err; e instanceof Error; e = e.cause) {
    if (e instanceof ApplicationFailure) return e.type ?? undefined;
  }
  return undefined;
}

export function createApp(client: Client, connection: Connection, redis: Redis) {
  const app = express();
  app.use(express.json());
  app.use(supplierRouter());

  app.get('/api/hotels', async (req, res) => {
    const parsed = parseSearchQuery(req.query);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const workflowId = `hotel-search-${parsed.value.city.replace(/\W+/g, '-')}-${randomUUID()}`;
    try {
      // The deadline stops the request hanging if no worker is polling.
      const result = await connection.withDeadline(Date.now() + 20_000, () =>
        client.workflow.execute<typeof hotelSearchWorkflow>('hotelSearchWorkflow', {
          workflowId,
          taskQueue: config.taskQueue,
          args: [parsed.value],
          workflowExecutionTimeout: '30 seconds',
        }),
      );
      if (result.failedSuppliers.length > 0) {
        res.set('X-Degraded-Suppliers', result.failedSuppliers.join(', '));
      }
      res.json(result.hotels);
    } catch (err) {
      const type = err instanceof WorkflowFailedError ? failureType(err.cause) : undefined;
      logger.error('Hotel search failed', { workflowId, type, error: errorMessage(err) });
      if (type === 'AllSuppliersFailed') res.status(502).json({ error: 'All suppliers are unavailable' });
      else if (type === 'StoreUnavailable') res.status(503).json({ error: 'Price filtering is temporarily unavailable' });
      else res.status(503).json({ error: 'Hotel search is temporarily unavailable' });
    }
  });

  app.get('/health', async (_req, res) => {
    const health = await getHealth(redis, connection);
    res.status(health.status === 'down' ? 503 : 200).json(health);
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = typeof err?.status === 'number' ? err.status : 500;
    logger.error('Unhandled request error', { error: errorMessage(err) });
    res.status(status).json({ error: status < 500 ? 'Bad request' : 'Internal server error' });
  };
  app.use(onError);

  return app;
}
