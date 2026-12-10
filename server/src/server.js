import { createApp } from './app.js';
import { getEnv } from './config/env.js';

const env = getEnv();
const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`VYRALEX API running on http://localhost:${env.port}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`El puerto ${env.port} ya está en uso. Cierra la instancia anterior o cambia PORT en .env.`);
    process.exitCode = 1;
    return;
  }
  throw error;
});

