import { NativeConnection, Worker } from '@temporalio/worker';
import { config } from '../config';
import { errorMessage, logger } from '../logger';
import { createRedis } from '../redis';
import { createActivities } from './activities';

async function main() {
  const redis = createRedis();
  const connection = await NativeConnection.connect({ address: config.temporalAddress });
  const worker = await Worker.create({
    connection,
    namespace: config.temporalNamespace,
    taskQueue: config.taskQueue,
    workflowsPath: require.resolve('./workflows'),
    activities: createActivities(redis),
  });

  logger.info('Worker started', { taskQueue: config.taskQueue });
  try {
    await worker.run(); // resolves after SIGINT/SIGTERM
  } finally {
    await connection.close();
    redis.disconnect();
  }
}

main().catch((err) => {
  logger.error('Worker failed', { error: errorMessage(err) });
  process.exit(1);
});
