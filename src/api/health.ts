import type { Connection } from '@temporalio/client';
import type Redis from 'ioredis';
import { config } from '../config';
import { errorMessage } from '../logger';
import { SUPPLIERS, type SupplierId } from '../types';

export interface Check {
  status: 'up' | 'down';
  latencyMs: number;
  error?: string;
}

async function check(probe: () => Promise<unknown>): Promise<Check> {
  const started = Date.now();
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      probe(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Timed out')), config.supplierTimeoutMs);
      }),
    ]);
    return { status: 'up', latencyMs: Date.now() - started };
  } catch (err) {
    return { status: 'down', latencyMs: Date.now() - started, error: errorMessage(err) };
  } finally {
    clearTimeout(timer);
  }
}

const checkSupplier = (id: SupplierId) =>
  check(async () => {
    const res = await fetch(new URL(`/${id}/hotels`, config.supplierBaseUrl), {
      signal: AbortSignal.timeout(config.supplierTimeoutMs),
    });
    await res.arrayBuffer();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  });

export async function getHealth(redis: Redis, temporal: Connection) {
  const [supplierA, supplierB, redisCheck, temporalCheck] = await Promise.all([
    checkSupplier('supplierA'),
    checkSupplier('supplierB'),
    check(() => redis.ping()),
    check(() => temporal.workflowService.getSystemInfo({})),
  ]);

  const suppliersUp = [supplierA, supplierB].filter((s) => s.status === 'up').length;
  const infraUp = redisCheck.status === 'up' && temporalCheck.status === 'up';
  const status =
    suppliersUp === 0 || temporalCheck.status === 'down'
      ? 'down'
      : suppliersUp < Object.keys(SUPPLIERS).length || !infraUp
        ? 'degraded'
        : 'ok';

  return {
    status,
    suppliers: { supplierA, supplierB },
    redis: redisCheck,
    temporal: temporalCheck,
  };
}
