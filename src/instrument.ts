import * as Sentry from '@sentry/node';
import { configService } from './shared/infrastructure/config';

const sentryConfig = configService.getSentryConfig();

// Only initialize Sentry if DSN is provided
if (sentryConfig.dsn) {
  // Determine release from environment (git SHA injected during deployment)
  const release =
    process.env.SENTRY_RELEASE || process.env.GIT_SHA || undefined;

  Sentry.init({
    dsn: sentryConfig.dsn,
    environment: sentryConfig.environment,
    release: release,
    // Logs (used by RequestRateMonitor for abuse detection) are billed on a
    // separate quota from spans — aggregates only, a few lines per minute.
    enableLogs: true,
    // Zero-value endpoints: never traced, never worth span quota
    ignoreTransactions: [
      /^GET \/\.well-known\//,
      /^GET \/api\/(docs|openapi\.json)/,
      /^GET \/oauth-client-metadata\.json/,
    ],
    // Sample by value instead of a flat rate (the flat 10% exhausted the
    // span quota and left us blind for weeks — 2026-12 incident review).
    // Abuse/volume monitoring for the public surfaces does NOT rely on
    // traces: RequestRateMonitor counts 100% of requests via logs.
    tracesSampler: ({ transactionContext, parentSampled }) => {
      // Don't break distributed tracing on already-sampled requests
      if (parentSampled) return 1;

      const name = transactionContext.name ?? '';

      // Public, unauthenticated, bot-heavy — near-zero, but nonzero so
      // traffic spikes still show up in trace volume
      if (name.includes('/xrpc') || name.includes('/mcp')) return 0.005;

      // Authenticated webapp traffic — enough to see DB latency shifts
      return 0.02;
    },
    // Send default PII (includes IP addresses, user data)
    sendDefaultPii: true,
  });

  // Add Fly.io-specific context tags
  Sentry.setTags({
    serverName: process.env.FLY_MACHINE_ID || 'local',
    region: process.env.FLY_REGION || 'local',
    processType: process.env.PROCESS_TYPE || 'unknown',
  });

  console.log(
    `[Sentry] Initialized for environment: ${sentryConfig.environment}${release ? ` (release: ${release})` : ''}`,
  );
} else {
  console.log('[Sentry] Skipped initialization (no DSN provided)');
}
