import app from './app';
import { env } from './config/env';

const server = app.listen(env.PORT, () => {
  console.log(
    `Diya Boutique backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
  );
});

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.PORT} is already in use.`);
  } else if (error.code === 'EACCES') {
    console.error(`Insufficient privileges to bind to port ${env.PORT}.`);
  } else {
    console.error(`Server startup failed: ${error.message}`);
  }
  process.exit(1);
});

export default server;
