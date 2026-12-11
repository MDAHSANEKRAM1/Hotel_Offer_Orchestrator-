const env = process.env;

export const config = {
  port: Number(env.PORT ?? 3000),
  redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
  redisTtlSeconds: Number(env.REDIS_TTL_SECONDS ?? 300),
  temporalAddress: env.TEMPORAL_ADDRESS ?? 'localhost:7233',
  temporalNamespace: env.TEMPORAL_NAMESPACE ?? 'default',
  taskQueue: env.TASK_QUEUE ?? 'hotel-offers',
  /** Where the worker (and health check) reaches the mock supplier APIs. */
  supplierBaseUrl: env.SUPPLIER_BASE_URL ?? `http://localhost:${env.PORT ?? 3000}`,
  supplierTimeoutMs: Number(env.SUPPLIER_TIMEOUT_MS ?? 2000),
  /** Enables the endpoint that switches a mock supplier on and off. Never enable in production. */
  faultInjection: env.ENABLE_FAULT_INJECTION === 'true',
};
