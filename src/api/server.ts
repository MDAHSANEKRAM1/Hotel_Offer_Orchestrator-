import { Client, Connection } from '@temporalio/client';
import { config } from '../config';
import { errorMessage, logger } from '../logger';
import { createRedis } from '../redis';
import { createApp } from './app';

async function main() {
  const redis = createRedis();
  const connection = await Connection.connect({ address: config.temporalAddress });
  const client = new Client({ connection, namespace: config.temporalNamespace });

  const server = createApp(client, connection, redis).listen(config.port, () => {
    logger.info('API listening', { port: config.port });
  });

  const shutdown = () => {
    server.close(async () => {
      await connection.close();
      redis.disconnect();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

main().catch((err) => {
  logger.error('API failed to start', { error: errorMessage(err) });
  process.exit(1);
});
