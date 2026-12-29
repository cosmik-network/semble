import { ATPROTO_NSID } from 'src/shared/constants/atproto';

// Users who linked at or after this instant are eligible for the post-sign-in
// onboarding redirect. Pinned to the date the redirect shipped rather than
// computed from "now", so the eligible cohort doesn't shift on every restart.
// Override with ONBOARDING_REDIRECT_AFTER (ISO 8601, UTC).
const DEFAULT_ONBOARDING_REDIRECT_AFTER = '2026-08-13T00:00:00Z';

export enum Environment {
  LOCAL = 'local',
  DEV = 'dev',
  PROD = 'prod',
}

export interface EnvironmentConfig {
  environment: Environment;
  runtime: {
    useMockPersistence: boolean;
    useMockAuth: boolean;
    useFakePublishers: boolean;
    useMockVectorDb: boolean;
  };
  database: {
    url: string;
    // Direct (non-pooled) connection for /api/stats queries. PgBouncer won't
    // forward the statement_timeout startup parameter, so the stats pool's
    // timeout only applies when this is set.
    statsUrl?: string;
  };
  auth: {
    jwtSecret: string;
    accessTokenExpiresIn: number;
    refreshTokenExpiresIn: number;
  };
  oauthClient: {
    // ES256 private key (PKCS8 PEM, optionally base64-encoded for single-line
    // secrets) used for private_key_jwt client authentication at the PDS.
    privateKeyPkcs8?: string;
    keyId?: string;
  };
  atproto: {
    firehoseWebsocket: string;
    jetstreamWebsocket: string;
    serviceEndpoint: string;
    baseUrl: string;
    baseCollection: string;
    collections: {
      card: string;
      collection: string;
      collectionLink: string;
      marginBookmark: string;
      marginNote: string;
      marginCollection: string;
      marginCollectionItem: string;
      collectionLinkRemoval: string;
      follow: string;
      connection: string;
      // Where annotation cards are published. Prod uses the third-party
      // at.margin.note lexicon; local/dev use environment-suffixed cosmik
      // variants so test writes never land in the real margin namespace.
      annotation: string;
    };
    serviceAccount: {
      identifier: string;
      appPassword: string;
    };
  };
  server: {
    port: number;
    host: string;
  };
  app: {
    appUrl: string;
    // Users who linked after this instant and have not started onboarding are
    // redirected to /onboarding after sign-in. Defaults to
    // DEFAULT_ONBOARDING_REDIRECT_AFTER; only an invalid override leaves it
    // unset, which disables the redirect.
    onboardingRedirectAfter?: Date;
  };
  iframely: {
    apiKey: string;
  };
  citoid: {
    baseUrl: string;
    apiKey: string;
  };
  openReview: {
    email: string;
    password: string;
  };
  upstash: {
    vectorUrl: string;
    vectorToken: string;
  };
  huggingface: {
    apiToken: string;
  };
  workers: {
    redisUrl: string;
    redisConfig: {
      host: string;
      port: number;
      password?: string;
      maxRetriesPerRequest: number | null; // Disable automatic retries
    };
  };
  sentry: {
    dsn: string;
    environment: string;
  };
  rateLimit: {
    // Off by default: flip on via RATE_LIMIT_ENABLED=true once the
    // RequestRateMonitor logs show where the thresholds should sit.
    enabled: boolean;
    // Per-IP, per-minute limits for the public surfaces (/xrpc, /mcp):
    // anonymous requests vs requests presenting credentials (Authorization
    // or X-API-Key — tier chosen pre-auth-validation; a spoofed header only
    // earns the higher, still-capped tier).
    anonPerMin: number;
    credPerMin: number;
  };
  responseCache: {
    // Off by default: flip on via RESPONSE_CACHE_ENABLED=true. Serves
    // anonymous GETs on the hot public endpoints from Redis so repeat
    // renders/polls of the same URL don't re-run the query fan-out.
    enabled: boolean;
    ttlSeconds: number;
  };
  stats: {
    apiKey: string | undefined;
  };
  objectStore: {
    // S3-compatible store for canvas documents and thumbnails (Tigris in
    // production). Null → filesystem fallback.
    bucket?: string;
    region: string;
    accessKeyId?: string;
    secretAccessKey?: string;
    endpoint?: string;
    // Where FileCanvasObjectStore writes when the S3 config is absent
    localDirectory: string;
  };
  tunnel: {
    enabled: boolean;
    frontendUrl: string;
    backendUrl: string;
    cookieDomain: string;
  };
}

export class EnvironmentConfigService {
  private config: EnvironmentConfig;

  constructor() {
    const environment = (process.env.NODE_ENV ||
      Environment.LOCAL) as Environment;

    const tunnelEnabled = process.env.TUNNEL === 'true';
    const tunnelFrontendUrl =
      process.env.TUNNEL_FRONTEND_URL ||
      'https://frontend-development.semble.cafe';
    const tunnelBackendUrl =
      process.env.TUNNEL_BACKEND_URL ||
      'https://backend-development.semble.cafe';
    const tunnelCookieDomain =
      process.env.TUNNEL_COOKIE_DOMAIN || '.semble.cafe';

    this.config = {
      environment,
      runtime: {
        useMockPersistence: this.determineMockPersistenceFlag(),
        useMockAuth: process.env.USE_MOCK_AUTH === 'true',
        useFakePublishers: process.env.USE_FAKE_PUBLISHERS === 'true',
        useMockVectorDb: process.env.USE_MOCK_VECTOR_DB === 'true',
      },
      database: {
        url:
          process.env.DATABASE_URL ||
          'postgres://postgres:postgres@localhost:5432/annotations',
        statsUrl: process.env.STATS_DATABASE_URL,
      },
      auth: {
        jwtSecret:
          process.env.JWT_SECRET || 'default-secret-change-in-production',
        accessTokenExpiresIn: parseInt(
          process.env.ACCESS_TOKEN_EXPIRES_IN || '3600',
        ),
        refreshTokenExpiresIn: parseInt(
          process.env.REFRESH_TOKEN_EXPIRES_IN || '2592000',
        ),
      },
      oauthClient: {
        privateKeyPkcs8: this.parsePrivateKeyPem(
          process.env.OAUTH_PRIVATE_KEY_PKCS8,
        ),
        keyId: process.env.OAUTH_KEY_ID,
      },
      atproto: {
        firehoseWebsocket:
          process.env.ATPROTO_FIREHOSE_WEBSOCKET ||
          'wss://relay1.us-west.bsky.network',
        jetstreamWebsocket:
          process.env.ATPROTO_JETSTREAM_WEBSOCKET ||
          'wss://jetstream2.us-west.bsky.network,wss://jetstream1.us-west.bsky.network,wss://jetstream2.us-east.bsky.network,wss://jetstream1.us-east.bsky.network',
        serviceEndpoint:
          process.env.ATPROTO_SERVICE_ENDPOINT || 'https://bsky.social',
        baseUrl: tunnelEnabled
          ? tunnelBackendUrl
          : process.env.BASE_URL || 'http://127.0.0.1:3000',
        baseCollection:
          environment === Environment.PROD
            ? ATPROTO_NSID.COSMIK.NAMESPACE
            : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}`,
        collections: {
          card:
            environment === Environment.PROD
              ? ATPROTO_NSID.COSMIK.CARD
              : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}.card`,
          collection:
            environment === Environment.PROD
              ? ATPROTO_NSID.COSMIK.COLLECTION
              : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}.collection`,
          collectionLink:
            environment === Environment.PROD
              ? ATPROTO_NSID.COSMIK.COLLECTION_LINK
              : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}.collectionLink`,
          collectionLinkRemoval:
            environment === Environment.PROD
              ? ATPROTO_NSID.COSMIK.COLLECTION_LINK_REMOVAL
              : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}.collectionLinkRemoval`,
          follow:
            environment === Environment.PROD
              ? ATPROTO_NSID.COSMIK.FOLLOW
              : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}.follow`,
          connection:
            environment === Environment.PROD
              ? ATPROTO_NSID.COSMIK.CONNECTION
              : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}.connection`,
          // Margin collections - no environment suffix
          marginBookmark: ATPROTO_NSID.MARGIN.BOOKMARK,
          marginCollection: ATPROTO_NSID.MARGIN.COLLECTION,
          marginCollectionItem: ATPROTO_NSID.MARGIN.COLLECTION_ITEM,
          marginNote: ATPROTO_NSID.MARGIN.NOTE,
          // Annotation records publish as at.margin.note only in prod;
          // local/dev write to environment-suffixed cosmik variants instead
          annotation:
            environment === Environment.PROD
              ? ATPROTO_NSID.MARGIN.NOTE
              : `${ATPROTO_NSID.COSMIK.NAMESPACE}.${environment}.annotation`,
        },
        serviceAccount: {
          identifier: process.env.BSKY_SERVICE_ACCOUNT_IDENTIFIER || '',
          appPassword: process.env.BSKY_SERVICE_ACCOUNT_APP_PASSWORD || '',
        },
      },
      server: {
        port: parseInt(process.env.PORT || '3000'),
        host: process.env.HOST || '127.0.0.1',
      },
      app: {
        appUrl: tunnelEnabled
          ? tunnelFrontendUrl
          : process.env.APP_URL || 'http://127.0.0.1:4000',
        onboardingRedirectAfter: this.parseOptionalDate(
          process.env.ONBOARDING_REDIRECT_AFTER ||
            DEFAULT_ONBOARDING_REDIRECT_AFTER,
          'ONBOARDING_REDIRECT_AFTER',
        ),
      },
      iframely: {
        apiKey: process.env.IFRAMELY_API_KEY || '',
      },
      citoid: {
        baseUrl: process.env.CITOID_BASE_URL || '',
        apiKey: process.env.CITOID_API_KEY || '',
      },
      openReview: {
        email: process.env.OPENREVIEW_EMAIL || '',
        password: process.env.OPENREVIEW_PASSWORD || '',
      },
      upstash: {
        vectorUrl: process.env.UPSTASH_VECTOR_REST_URL || '',
        vectorToken: process.env.UPSTASH_VECTOR_REST_TOKEN || '',
      },
      huggingface: {
        apiToken: process.env.HUGGINGFACE_API_TOKEN || '',
      },
      workers: {
        redisConfig: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
          password: process.env.REDIS_PASSWORD || undefined,
          maxRetriesPerRequest: null, // Disable automatic retries
        },
        redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
      },
      sentry: {
        dsn: process.env.SENTRY_DSN || '',
        environment: environment,
      },
      rateLimit: {
        enabled: process.env.RATE_LIMIT_ENABLED === 'true',
        anonPerMin: parseInt(process.env.RATE_LIMIT_ANON_PER_MIN || '60', 10),
        credPerMin: parseInt(process.env.RATE_LIMIT_CRED_PER_MIN || '600', 10),
      },
      responseCache: {
        enabled: process.env.RESPONSE_CACHE_ENABLED === 'true',
        ttlSeconds: parseInt(
          process.env.RESPONSE_CACHE_TTL_SECONDS || '300',
          10,
        ),
      },
      stats: {
        apiKey: process.env.STATS_API_KEY,
      },
      objectStore: {
        bucket: process.env.S3_BUCKET || undefined,
        region: process.env.S3_REGION || 'auto',
        accessKeyId: process.env.S3_ACCESS_KEY || undefined,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || undefined,
        endpoint: process.env.S3_ENDPOINT || undefined,
        localDirectory: process.env.CANVAS_STORAGE_DIR || '.canvas-objects',
      },
      tunnel: {
        enabled: tunnelEnabled,
        frontendUrl: tunnelFrontendUrl,
        backendUrl: tunnelBackendUrl,
        cookieDomain: tunnelCookieDomain,
      },
    };

    this.applyEnvironmentSpecificConfig();
  }

  private applyEnvironmentSpecificConfig(): void {
    switch (this.config.environment) {
      case Environment.DEV:
        // Dev runs as a confidential OAuth client (private_key_jwt); a
        // missing key would silently fall back to a public client with
        // 2-week PDS sessions, so fail loudly instead. Set the Fly secrets
        // before deploying: OAUTH_PRIVATE_KEY_PKCS8 (base64 PKCS8 PEM) and
        // OAUTH_KEY_ID.
        if (
          !this.config.oauthClient.privateKeyPkcs8 ||
          !this.config.oauthClient.keyId
        ) {
          throw new Error(
            'OAUTH_PRIVATE_KEY_PKCS8 and OAUTH_KEY_ID must be set in the dev environment',
          );
        }
        break;
      case Environment.PROD:
        // Override defaults with production-specific values
        if (
          this.config.auth.jwtSecret === 'default-secret-change-in-production'
        ) {
          throw new Error('JWT secret must be set in production environment');
        }
        // Same as dev: prod runs as a confidential OAuth client, so a missing
        // key must fail loudly rather than silently fall back to public.
        if (
          !this.config.oauthClient.privateKeyPkcs8 ||
          !this.config.oauthClient.keyId
        ) {
          throw new Error(
            'OAUTH_PRIVATE_KEY_PKCS8 and OAUTH_KEY_ID must be set in the production environment',
          );
        }
        break;
      case Environment.LOCAL:
      default:
        // Local development defaults are already set
        break;
    }
  }

  public get(): EnvironmentConfig {
    return this.config;
  }

  public getDatabaseConfig() {
    return this.config.database;
  }

  public getAuthConfig() {
    return this.config.auth;
  }

  public getOAuthClientConfig() {
    return this.config.oauthClient;
  }

  public getAtProtoConfig() {
    return this.config.atproto;
  }

  public getAtProtoCollections() {
    return this.config.atproto.collections;
  }

  public getAtProtoBaseCollection() {
    return this.config.atproto.baseCollection;
  }

  public getAtProtoServiceAccount() {
    return this.config.atproto.serviceAccount;
  }

  public getServerConfig() {
    return this.config.server;
  }
  public getAppConfig() {
    return this.config.app;
  }

  public getIFramelyApiKey(): string {
    return this.config.iframely.apiKey;
  }

  public getCitoidConfig() {
    return this.config.citoid;
  }

  public getOpenReviewConfig() {
    return this.config.openReview;
  }

  public getUpstashConfig() {
    return this.config.upstash;
  }

  public getHuggingFaceConfig() {
    return this.config.huggingface;
  }

  public getWorkersConfig() {
    return this.config.workers;
  }

  public getRedisConfig() {
    return this.config.workers.redisConfig;
  }

  public getSentryConfig() {
    return this.config.sentry;
  }

  public getRateLimitConfig() {
    return this.config.rateLimit;
  }

  public getResponseCacheConfig() {
    return this.config.responseCache;
  }

  public getObjectStoreConfig() {
    return this.config.objectStore;
  }

  public getStatsConfig() {
    return this.config.stats;
  }

  public getRuntimeConfig() {
    return this.config.runtime;
  }

  public getTunnelConfig() {
    return this.config.tunnel;
  }

  public isTunnelMode(): boolean {
    return this.config.tunnel.enabled;
  }

  public shouldUseMockPersistence(): boolean {
    return this.config.runtime.useMockPersistence;
  }

  public shouldUseMockRepos(): boolean {
    return this.config.runtime.useMockPersistence;
  }

  public shouldUseInMemoryEvents(): boolean {
    return this.config.runtime.useMockPersistence;
  }

  public shouldUseMockAuth(): boolean {
    return this.config.runtime.useMockAuth;
  }

  public shouldUseFakePublishers(): boolean {
    return this.config.runtime.useFakePublishers;
  }

  public shouldUseMockVectorDb(): boolean {
    return this.config.runtime.useMockVectorDb;
  }

  // Convenience methods for common combinations
  public isFullyMocked(): boolean {
    const r = this.config.runtime;
    return r.useMockPersistence && r.useMockAuth && r.useFakePublishers;
  }

  public isMockPersistenceEnabled(): boolean {
    return this.config.runtime.useMockPersistence;
  }

  private determineMockPersistenceFlag(): boolean {
    // New unified flag takes precedence
    if (process.env.USE_MOCK_PERSISTENCE !== undefined) {
      return process.env.USE_MOCK_PERSISTENCE === 'true';
    }

    // Legacy support - if either old flag is false, persistence is disabled
    if (
      process.env.USE_MOCK_REPOS === 'true' ||
      process.env.USE_IN_MEMORY_EVENTS === 'true'
    ) {
      return true;
    }

    // Default to false (use mock persistence) unless explicitly enabled
    return false;
  }

  // Accepts the key either as a raw PKCS8 PEM or base64-encoded (Fly secrets
  // are easier to manage as a single line). Returns undefined when unset.
  private parsePrivateKeyPem(value: string | undefined): string | undefined {
    if (!value) return undefined;
    if (value.includes('-----BEGIN')) return value;
    const decoded = Buffer.from(value, 'base64').toString('utf8');
    if (decoded.includes('-----BEGIN')) return decoded;
    console.warn(
      '[config] OAUTH_PRIVATE_KEY_PKCS8 is neither a PEM nor base64-encoded PEM; ignoring',
    );
    return undefined;
  }

  // Parses an ISO 8601 instant, e.g. 2026-08-01T00:00:00Z. Returns undefined for
  // missing or unparseable values so a bad value disables the dependent feature
  // rather than silently enabling it for everyone.
  private parseOptionalDate(
    value: string | undefined,
    name: string,
  ): Date | undefined {
    if (!value) {
      return undefined;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      console.warn(`[config] Ignoring invalid date for ${name}: "${value}"`);
      return undefined;
    }

    return parsed;
  }
}
