import app from './src/app.js';
import { connectDatabase, disconnectDatabase } from './src/config/database.js';
import { env } from './src/config/env.js';

let server;

async function startServer() {
  await connectDatabase();

  server = app.listen(env.port, () => {
    console.log(`Product Catalogue API listening on port ${env.port} (${env.nodeEnv})`);
  });

  server.on('error', (error) => {
    console.error('Unable to start the API server:', error);
    disconnectDatabase()
      .catch((disconnectError) => {
        console.error('Error while closing the database connection:', disconnectError);
      })
      .finally(() => {
        process.exitCode = 1;
      });
  });

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

function shutdown(signal) {
  console.log(`${signal} received; closing the API server`);
  server.close(async (error) => {
    if (error) {
      console.error('Error while closing the API server:', error);
      process.exitCode = 1;
      return;
    }

    try {
      await disconnectDatabase();
      console.log('API server and database connection closed');
    } catch (disconnectError) {
      console.error('Error while closing the database connection:', disconnectError);
      process.exitCode = 1;
    }
  });
}

startServer().catch((error) => {
  console.error('Unable to start the API server:', error);
  process.exitCode = 1;
});
