import app from './app.js';
import { config } from './config/env.js';
import { flushRateLimitAuditMetrics } from './services/auditLogger.js';

const PORT = config.port;

const server = app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(` SYNTAX STUDIO API SERVER STARTED`);
  console.log(` Mode: ${config.nodeEnv}`);
  console.log(` Port: ${PORT}`);
  console.log(` API Base: http://localhost:${PORT}/api`);
  console.log(` Health: http://localhost:${PORT}/api/health`);
  console.log(` Client URL: ${config.clientUrl}`);
  console.log(`===============================================`);
});

// Explicit HTTP timeouts tuned for Render + Cloudflare reverse proxies:
// - keepAliveTimeout (65s) > upstream proxy idle timeout (typically 60s) to prevent 502 socket races
// - headersTimeout (66s) strictly > keepAliveTimeout per Node.js requirement
// - requestTimeout (90s) >= headersTimeout to guard against slowloris while allowing uploads/email sends
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
server.requestTimeout = 90_000;

let isShuttingDown = false;
async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`Received ${signal}. Flushing audit metrics and shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Forced exit after shutdown timeout');
    process.exit(1);
  }, 10_000);
  if (typeof forceExitTimer.unref === 'function') {
    forceExitTimer.unref();
  }

  try {
    await flushRateLimitAuditMetrics();
  } catch {
    // non-fatal during shutdown
  }

  server.close(() => {
    clearTimeout(forceExitTimer);
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled rejections and uncaught exceptions
process.on('unhandledRejection', (err) => {
  console.error('💥 Unhandled Rejection:', err);
});

process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err);
  process.exit(1);
});

export default server;
