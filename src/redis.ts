import Redis from 'ioredis';
import { config } from './config';
import { errorMessage, logger } from './logger';

export function createRedis(): Redis {
  const redis = new Redis(config.redisUrl, {
    // Fail fast so requests and health checks do not hang while Redis is down.
    maxRetriesPerRequest: 1,
    commandTimeout: 2000,
  });
  redis.on('error', (err) => logger.error('Redis connection error', { error: errorMessage(err) }));
  return redis;
}
