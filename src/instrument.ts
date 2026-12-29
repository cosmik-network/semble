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
    // Note: no parentSampled override — we have no upstream instrumented
    // service (the webapp has no browser Sentry SDK), so the only incoming
    // `sentry-trace` headers are from external clients, who could otherwise
    // force 100% sampling by crafting the header. Re-add the override only
    // if a trusted instrumented upstream appears.
    //
    // The OTel-based Node SDK invokes this per-span with { name, attributes,
    // parentSampled, parentSampleRate, inheritOrSampleWith } — NOT the legacy
    // { transactionContext } shape (destructure that and the first inbound
    // request crashes the process; 2026-12-29 dev crash-loop). Child spans
    // must inherit the root's decision via inheritOrSampleWith, or a sampled
    // root can lose its DB/http children to independent coin flips.
    tracesSampler: (samplingContext) => {
      const name: string = samplingContext.name ?? '';

      // Public, unauthenticated, bot-heavy — near-zero, but nonzero so
      // traffic spikes still show up in trace volume
      const rate =
        name.includes('/xrpc') || name.includes('/mcp') ? 0.005 : 0.02;

      // No parent (root span): the SDK returns our rate. Parent present:
      // inherit its decision so whole traces sample or drop together.
      return samplingContext.inheritOrSampleWith
        ? samplingContext.inheritOrSampleWith(rate)
        : rate;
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
