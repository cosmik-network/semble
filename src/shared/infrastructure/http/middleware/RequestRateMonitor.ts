import { RequestHandler } from 'express';
import * as Sentry from '@sentry/node';
import { AuthenticatedRequest } from './AuthMiddleware';

const FLUSH_INTERVAL_MS = 60_000;
// Per-minute requests before an endpoint (or IP) is worth a log line
const ENDPOINT_LOG_THRESHOLD = 10;
const IP_LOG_THRESHOLD = 50;
const MAX_IPS_LOGGED = 5;
// Severe-abuse thresholds: escalate from logs to a Sentry event (issue) so
// alert rules can page. Well above legitimate single-user traffic.
const ENDPOINT_EVENT_THRESHOLD = 1000;
const IP_EVENT_THRESHOLD = 300;

/**
 * Lightweight request-rate monitor for abuse detection on the public
 * surfaces (/xrpc, /mcp) and the authenticated /api router.
 *
 * Counts every request in memory and flushes aggregates once a minute as
 * Sentry logs (separate quota from spans) plus a console line for Fly logs.
 * Unlike trace sampling, this sees 100% of requests, so a bot hammering an
 * endpoint shows up as a real count, not a sampled estimate.
 */
export function createRequestRateMonitor(): RequestHandler {
  // key: "surface|METHOD route|authBucket|userAgentFamily" -> requests this window
  const endpointCounts = new Map<string, number>();
  const ipCounts = new Map<string, number>();

  const timer = setInterval(flush, FLUSH_INTERVAL_MS);
  timer.unref();

  function bump(map: Map<string, number>, key: string) {
    map.set(key, (map.get(key) ?? 0) + 1);
  }

  function flush() {
    if (endpointCounts.size === 0) return;

    const totals = new Map<string, number>();
    for (const [key, count] of endpointCounts) {
      const [
        surface = 'other',
        endpoint = '',
        auth = 'none',
        userAgent = 'none',
      ] = key.split('|');
      totals.set(surface, (totals.get(surface) ?? 0) + count);

      if (count >= ENDPOINT_LOG_THRESHOLD) {
        logHotEndpoint(surface, endpoint, auth, userAgent, count);

        if (count >= ENDPOINT_EVENT_THRESHOLD) {
          captureAbuse(
            `Abnormal request rate: ${count} req/min on ${surface}${endpoint} (auth=${auth}, ua=${userAgent})`,
            { surface, endpoint, auth, userAgent, count },
          );
        }
      }
    }

    const summary = [...totals.entries()]
      .map(([surface, count]) => `${surface}=${count}`)
      .join(' ');
    console.log(`[request-rate] last minute: ${summary}`);

    // Top talkers by IP — the clearest single-source abuse signal
    const hotIps = [...ipCounts.entries()]
      .filter(([, count]) => count >= IP_LOG_THRESHOLD)
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_IPS_LOGGED);
    for (const [ip, count] of hotIps) {
      console.log(`[request-rate] hot ip: ${ip} count=${count}`);
      sendLog('request_rate.hot_ip', { ip, count });

      if (count >= IP_EVENT_THRESHOLD) {
        captureAbuse(`Abnormal request rate: ${count} req/min from ${ip}`, {
          ip,
          count,
        });
      }
    }

    endpointCounts.clear();
    ipCounts.clear();
  }

  function logHotEndpoint(
    surface: string,
    endpoint: string,
    auth: string,
    userAgent: string,
    count: number,
  ) {
    console.log(
      `[request-rate] hot endpoint: ${surface} ${endpoint} auth=${auth} ua=${userAgent} count=${count}`,
    );
    sendLog('request_rate.hot_endpoint', {
      surface,
      endpoint,
      auth,
      userAgent,
      count,
    });
  }

  function sendLog(message: string, attributes: Record<string, unknown>) {
    // Logs only flow if Sentry was initialized with enableLogs; console
    // output above keeps Fly logs working regardless.
    try {
      if (Sentry.isInitialized()) {
        Sentry.logger.warn(message, { attributes });
      }
    } catch {
      // Never let telemetry affect the request path
    }
  }

  function captureAbuse(message: string, tags: Record<string, unknown>) {
    try {
      if (Sentry.isInitialized()) {
        Sentry.captureMessage(message, {
          level: 'warning',
          tags: {
            abuse: 'request_rate',
            ...Object.fromEntries(
              Object.entries(tags).map(([k, v]) => [k, String(v)]),
            ),
          },
        });
      }
    } catch {
      // Never let telemetry affect the request path
    }
  }

  return (req, res, next) => {
    // 'close' fires for every response, including client-aborted requests
    // ('finish' alone misses those — and bots abort aggressively)
    res.on('close', () => {
      const path = req.path;
      const surface = path.startsWith('/xrpc')
        ? 'xrpc'
        : path.startsWith('/mcp')
          ? 'mcp'
          : path.startsWith('/api')
            ? 'api'
            : 'other';

      // Route pattern (e.g. /xrpc/cards/:id) so calls aggregate per endpoint
      // and query strings / path params stay out of the key.
      const endpoint = `${req.baseUrl}${req.route?.path ?? req.path}`;

      const authMethod = (req as AuthenticatedRequest).authMethod;
      const auth = authMethod ?? 'none';

      const userAgent =
        (typeof req.headers['user-agent'] === 'string'
          ? req.headers['user-agent'].split(/\s+/)[0]
          : '') || 'none';

      bump(
        endpointCounts,
        `${surface}|${req.method} ${endpoint}|${auth}|${userAgent}`,
      );

      // Fly terminates TLS; the real client IP arrives in this header.
      const ip =
        (typeof req.headers['fly-client-ip'] === 'string' &&
          req.headers['fly-client-ip']) ||
        req.ip;
      if (ip) bump(ipCounts, ip);
    });
    next();
  };
}
