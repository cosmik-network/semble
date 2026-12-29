import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { Router } from 'express';
import * as Sentry from '@sentry/node';
import { openApiDocument } from './openapi';
import { registerUserRoutes } from '../../../modules/user/infrastructure/http/routes/userRoutes';
import { registerEndOfYearRoutes } from '../../../modules/analytics/infrastructure/http/routes/endOfYearRoutes';
import { createStatsRoutes } from '../../../modules/user/infrastructure/http/routes/statsRoutes';
import { OnboardingStatsComposer } from '../../../modules/analytics/application/OnboardingStatsComposer';
import { CachedProductAnalyticsQueryRepository } from '../../../modules/analytics/infrastructure/repositories/CachedProductAnalyticsQueryRepository';
import { BatchProfileFetcher } from '../../../modules/cards/application/services/BatchProfileFetcher';
import { createAtprotoRoutes } from '../../../modules/atproto/infrastructure/atprotoRoutes';
import { registerCardsModuleRoutes } from '../../../modules/cards/infrastructure/http/routes';
import { registerConnectionRoutes } from '../../../modules/cards/infrastructure/http/routes/connectionRoutes';
import { registerTagRoutes } from '../../../modules/cards/infrastructure/http/routes/tagRoutes';
import { registerGraphRoutes } from '../../../modules/cards/infrastructure/http/routes/graphRoutes';
import { registerFeedRoutes } from '../../../modules/feeds/infrastructure/http/routes/feedRoutes';
import { registerSearchRoutes } from '../../../modules/search/infrastructure/http/routes/searchRoutes';
import { registerNotificationRoutes } from '../../../modules/notifications/infrastructure/http/routes/notificationRoutes';
import { registerCanvasRoutes } from '../../../modules/canvas/infrastructure/http/routes/canvasRoutes';
import { createTestRoutes } from './routes/testRoutes';
import { createMcpRoutes } from '../../../modules/mcp/infrastructure/http/mcpRoutes';
import {
  EnvironmentConfigService,
  Environment,
} from '../config/EnvironmentConfigService';
import { createApiUsageLogger } from './middleware/ApiUsageLogger';
import { createRequestRateMonitor } from './middleware/RequestRateMonitor';
import { createRateLimiter } from './middleware/RateLimiter';
import { createAnonymousResponseCache } from './middleware/AnonymousResponseCache';
import { RedisFactory } from '../redis/RedisFactory';
import { RepositoryFactory } from './factories/RepositoryFactory';
import { ServiceFactory } from './factories/ServiceFactory';
import { UseCaseFactory } from './factories/UseCaseFactory';
import { ControllerFactory } from './factories/ControllerFactory';

export const createExpressApp = async (
  configService: EnvironmentConfigService,
): Promise<Express> => {
  const app = express();
  app.set('query parser', 'extended');

  // Request-rate aggregation for abuse detection on the public surfaces.
  // Mounted first so blocked requests (e.g. the 403'd Lightpanda scraper
  // below) are counted too — a 403 flood is itself an abuse signal.
  app.use(createRequestRateMonitor());

  // Determine allowed origins based on environment
  const getAllowedOrigins = () => {
    const environment = configService.get().environment;
    const appUrl = configService.getAppConfig().appUrl;
    const tunnel = configService.getTunnelConfig();

    switch (environment) {
      case Environment.PROD:
        return ['https://semble.so', 'https://api.semble.so'];
      case Environment.DEV:
        return ['https://dev.semble.so', 'https://api.dev.semble.so'];
      case Environment.LOCAL:
      default: {
        const origins = [
          'http://localhost:4000',
          'http://127.0.0.1:4000',
          appUrl,
          'http://localhost:3000',
          'http://127.0.0.1:3000',
        ];
        if (tunnel.enabled) {
          origins.push(tunnel.frontendUrl, tunnel.backendUrl);
        }
        return origins;
      }
    }
  };

  const environment = configService.get().environment;
  const allowedOrigins = getAllowedOrigins();
  const allowedMethods = ['GET', 'POST', 'PUT', 'DELETE'];
  const allowedOriginsSet = new Set(allowedOrigins);

  // Middleware setup
  // TEMP: block Lightpanda headless scraper, correlated with DB latency spikes
  app.use((req, res, next) => {
    if (req.get('user-agent')?.startsWith('Lightpanda')) {
      res.status(403).end();
      return;
    }
    next();
  });
  app.use(cookieParser()); // Parse cookies from incoming requests

  // Redis-backed per-IP rate limiting on the public surfaces (/xrpc, /mcp).
  // Env-gated and OFF by default: enable with RATE_LIMIT_ENABLED=true once
  // the RequestRateMonitor logs show where the thresholds should sit.
  // Dedicated connection with retries disabled — the limiter fails open and
  // must not queue requests behind a slow Redis.
  const rateLimitConfig = configService.getRateLimitConfig();
  if (rateLimitConfig.enabled) {
    app.use(
      createRateLimiter({
        redis: RedisFactory.createFromEnv({ maxRetriesPerRequest: 0 }),
        anonPerMin: rateLimitConfig.anonPerMin,
        credPerMin: rateLimitConfig.credPerMin,
      }),
    );
    console.log(
      `[rate-limit] enabled: anon ${rateLimitConfig.anonPerMin}/min, cred ${rateLimitConfig.credPerMin}/min per IP on /xrpc and /mcp`,
    );
  }

  // Redis cache-aside for anonymous GETs on the hot public endpoints (see
  // the allowlist in the middleware). Env-gated and OFF by default: enable
  // with RESPONSE_CACHE_ENABLED=true. Same fail-open Redis contract as the
  // rate limiter.
  const responseCacheConfig = configService.getResponseCacheConfig();
  if (responseCacheConfig.enabled) {
    app.use(
      createAnonymousResponseCache({
        redis: RedisFactory.createFromEnv({ maxRetriesPerRequest: 0 }),
        ttlSeconds: responseCacheConfig.ttlSeconds,
      }),
    );
    console.log(
      `[response-cache] enabled: anonymous GETs on ${responseCacheConfig.ttlSeconds}s TTL`,
    );
  }
  // Canvas document snapshots run to several MB, so the default 100kb won't do
  app.use(express.json({ limit: '30mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Create all dependencies using factories
  const repositories = RepositoryFactory.create(configService);
  const services = await ServiceFactory.createForWebApp(
    configService,
    repositories,
  );
  const useCases = UseCaseFactory.createForWebApp(repositories, services);

  // Construct serviceDid for XRPC
  const baseUrl = configService.getAtProtoConfig().baseUrl;
  const serviceDid = `did:web:${baseUrl.replace(/^https?:\/\//, '')}`;

  const controllers = ControllerFactory.create(
    useCases,
    services.cookieService,
    services,
    repositories,
    configService.getAppConfig().appUrl,
    serviceDid,
  );

  // OAuth client metadata endpoint
  app.get('/oauth-client-metadata.json', (req, res) => {
    res.json(services.nodeOauthClient.clientMetadata);
  });

  // DID Web endpoint
  app.get('/.well-known/did.json', (req, res) => {
    return res.json({
      '@context': ['https://www.w3.org/ns/did/v1'],
      id: serviceDid,
      service: [
        {
          id: '#mention_search',
          type: 'MentionSearchService',
          serviceEndpoint: `https://${baseUrl.replace(/^https?:\/\//, '')}`,
        },
      ],
    });
  });

  // AtProto routes (mounted as sub-router — not REST API endpoints)
  const atprotoRouter = Router();
  createAtprotoRoutes(atprotoRouter, services.nodeOauthClient);
  app.use('/atproto', atprotoRouter);

  // OpenAPI spec and Scalar docs — public, no auth required
  app.get('/api/openapi.json', (req, res) => res.json(openApiDocument));
  app.get('/api/docs', (req, res) => {
    const baseUrl = configService.getAtProtoConfig().baseUrl;
    const specUrl = `${baseUrl}/api/openapi.json`;
    res.setHeader('Content-Type', 'text/html');
    res.send(`<!doctype html>
<html>
  <head>
    <title>Semble API Docs</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <script
      id="api-reference"
      data-url="${specUrl}"
      data-configuration='{"authentication":{"preferredSecurityScheme":"apiKey"}}'
    ></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`);
  });

  // MCP server (Streamable HTTP transport) — open CORS, no credentials; auth is
  // the user's Semble API key as a X-API-Key header. Mounted before the /api router.
  const apiBaseUrl = configService.getAtProtoConfig().baseUrl;
  const mcpRouter = Router();
  mcpRouter.use(
    cors({
      origin: '*',
      credentials: false,
      methods: ['GET', 'POST', 'DELETE'],
      // The MCP session header must be exposed/allowed for the transport.
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-API-Key',
        'Mcp-Session-Id',
      ],
      exposedHeaders: ['Mcp-Session-Id'],
    }),
  );
  createMcpRoutes(
    mcpRouter,
    services.apiKeyService,
    apiBaseUrl,
    allowedOrigins,
  );
  app.use('/mcp', mcpRouter);

  // MCP server card — enables one-click auto-discovery for MCP clients.
  app.get('/.well-known/mcp.json', (req, res) => {
    res.json({
      name: 'semble',
      description: 'Interact with your Semble cards, collections, and notes.',
      icon: `${configService.getAppConfig().appUrl}/semble-icon-512x512.png`,
      endpoint: `${apiBaseUrl}/mcp`,
    });
  });

  // AI discovery document — links MCP, OpenAPI, and auth together.
  app.get('/.well-known/ai', (req, res) => {
    res.json({
      aiendpoint: '1.0',
      service: {
        name: 'Semble',
        description: 'Knowledge management platform built on the AT Protocol.',
        url: configService.getAppConfig().appUrl,
      },
      auth: {
        type: 'apiKey',
        header: 'X-API-Key',
        description: 'Pass your Semble API key in the X-API-Key header.',
      },
      client_identification: {
        header: 'X-Semble-Client',
        required: false,
        description:
          'Optional. Send a short identifier for your integration (e.g. ' +
          '"my-plugin") so Semble can understand which tools people use. ' +
          'Values are lowercased; after lowercasing they must match ' +
          '^[a-z0-9][a-z0-9_-]{0,31}$ or they are ignored.',
      },
      meta: {
        openapi_url: `${apiBaseUrl}/api/openapi.json`,
        mcp_server_url: `${apiBaseUrl}/mcp`,
        mcp_discovery_url: `${apiBaseUrl}/.well-known/mcp.json`,
      },
    });
  });

  // Test and stats routes — mounted before /api router to avoid prefix shadowing
  const testRouter = Router();
  createTestRoutes(testRouter);
  app.use('/api/test', testRouter);

  const statsRouter = Router();
  const cachedProductAnalyticsQueryRepository =
    new CachedProductAnalyticsQueryRepository(
      repositories.productAnalyticsQueryRepository,
      services.statsCache,
    );
  const onboardingStatsComposer = new OnboardingStatsComposer(
    cachedProductAnalyticsQueryRepository,
    new BatchProfileFetcher(services.profileService),
    repositories.collectionRepository,
    repositories.connectionRepository,
    services.statsCache,
  );
  createStatsRoutes(
    statsRouter,
    services.statsApiKeyMiddleware,
    controllers.getUserStatsController,
    cachedProductAnalyticsQueryRepository,
    onboardingStatsComposer,
  );
  app.use('/api/stats', statsRouter);

  // Records authenticated non-webapp API calls (API key / bearer JWT) for
  // usage analytics; cookie-authenticated webapp traffic is skipped.
  const apiUsageLogger = createApiUsageLogger(
    repositories.apiRequestLogRepository,
  );

  // /api router — strict CORS with credentials (internal frontend use)
  const apiRouter = Router();
  apiRouter.use(apiUsageLogger);
  apiRouter.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOriginsSet.has(origin)) {
          callback(null, origin || true);
        } else {
          callback(new Error(`Origin ${origin} not allowed`));
        }
      },
      credentials: true,
      methods: allowedMethods,
    }),
  );

  // /xrpc router — open CORS, no credentials (public API access)
  const xrpcRouter = Router();
  xrpcRouter.use(apiUsageLogger);
  xrpcRouter.use(
    cors({
      origin: '*',
      credentials: false,
      methods: allowedMethods,
    }),
  );

  // XRPC mention search endpoint (AT Protocol interop — public, xrpc only)
  xrpcRouter.get('/parts.page.mention.search', (req, res) => {
    console.log('Received XRPC mention search request with query:', req.query);
    return controllers.pagePartsSearchController.execute(req, res);
  });

  const registerAllRoutes = (router: Router) => {
    registerUserRoutes(
      router,
      services.authMiddleware,
      controllers.initiateOAuthSignInController,
      controllers.completeOAuthSignInController,
      controllers.loginWithAppPasswordController,
      controllers.logoutController,
      controllers.getMyProfileController,
      controllers.getUserProfileController,
      controllers.refreshAccessTokenController,
      controllers.generateExtensionTokensController,
      controllers.followTargetController,
      controllers.followManyUsersController,
      controllers.unfollowTargetController,
      controllers.getBskyFollowedSembleUsersController,
      controllers.getFollowingUsersController,
      controllers.getFollowersController,
      controllers.getFollowingCollectionsController,
      controllers.getFollowingCountController,
      controllers.getFollowersCountController,
      controllers.getFollowingCollectionsCountController,
      controllers.listApiKeysController,
      controllers.createApiKeyController,
      controllers.updateApiKeyController,
      controllers.revokeApiKeyController,
      controllers.getOnboardingStateController,
      controllers.updateOnboardingStateController,
    );

    registerCardsModuleRoutes(
      router,
      services.authMiddleware,
      // Card controllers
      controllers.addUrlToLibraryController,
      controllers.addAnnotationToLibraryController,
      controllers.addCardToLibraryController,
      controllers.addCardToCollectionController,
      controllers.updateNoteCardController,
      controllers.updateUrlCardAssociationsController,
      controllers.updateAnnotationAssociationsController,
      controllers.removeCardFromLibraryController,
      controllers.removeCardFromCollectionController,
      controllers.getUrlMetadataController,
      controllers.getUrlCardViewController,
      controllers.getLibrariesForCardController,
      controllers.getMyUrlCardsController,
      controllers.getUserUrlCardsController,
      controllers.getUrlStatusForMyLibraryController,
      controllers.getAnnotationStatusForMyLibraryController,
      controllers.getLibrariesForUrlController,
      controllers.getNoteCardsForUrlController,
      controllers.getAnnotationsForUrlController,
      controllers.getAnnotationController,
      controllers.getNotesForAnnotationController,
      controllers.getLibrariesForAnnotationController,
      controllers.searchUrlsController,
      controllers.getBatchUrlStatsController,
      // Collection controllers
      controllers.createCollectionController,
      controllers.updateCollectionController,
      controllers.deleteCollectionController,
      controllers.getCollectionPageController,
      controllers.getCollectionPageByAtUriController,
      controllers.getMyCollectionsController,
      controllers.getCollectionsController,
      controllers.getCollectionsForUrlController,
      controllers.getCollectionsForAnnotationController,
      controllers.getRecommendedCollectionsForUrlController,
      controllers.searchCollectionsController,
      controllers.getOpenCollectionsWithContributorController,
      controllers.getCollectionFollowersController,
      controllers.getCollectionFollowersCountController,
      controllers.getCollectionContributorsController,
    );

    registerConnectionRoutes(
      router,
      services.authMiddleware,
      controllers.createConnectionController,
      controllers.updateConnectionController,
      controllers.deleteConnectionController,
      controllers.getConnectionsController,
      controllers.getConnectionsForUrlController,
      controllers.getConnectionsForAnnotationController,
    );

    registerTagRoutes(
      router,
      services.authMiddleware,
      controllers.getTagsController,
      controllers.getTaggedItemsController,
    );

    registerGraphRoutes(
      router,
      services.authMiddleware,
      controllers.getGraphDataController,
      controllers.getUserGraphDataController,
      controllers.getUrlGraphDataController,
      controllers.subscribeToTargetController,
      controllers.unsubscribeFromTargetController,
      controllers.updateSubscriptionController,
      controllers.getMySubscriptionsController,
    );

    registerFeedRoutes(
      router,
      services.authMiddleware,
      controllers.getGlobalFeedController,
      controllers.getGemActivityFeedController,
      controllers.getFollowingFeedController,
      controllers.getBskyFollowingFeedController,
    );

    registerSearchRoutes(
      router,
      services.authMiddleware,
      controllers.getSimilarCardsForUrlController,
      controllers.searchBskyPostsForUrlController,
      controllers.semanticSearchUrlsController,
      controllers.searchAtProtoAccountsController,
      controllers.searchLeafletDocsForUrlController,
      controllers.recommendedCardsController,
      controllers.recommendedUsersController,
      controllers.recommendedCollectionsController,
    );

    registerNotificationRoutes(
      router,
      services.authMiddleware,
      controllers.getMyNotificationsController,
      controllers.getUnreadNotificationCountController,
      controllers.markNotificationsAsReadController,
      controllers.markAllNotificationsAsReadController,
    );

    registerCanvasRoutes(
      router,
      services.authMiddleware,
      controllers.canvasController,
    );
  };

  registerAllRoutes(apiRouter);
  registerAllRoutes(xrpcRouter);

  // Public end-of-year rewind (shareable, takes an arbitrary did — hence
  // not inside registerAllRoutes, which is also mounted on the xrpc router)
  registerEndOfYearRoutes(
    apiRouter,
    repositories.endOfYearRewindRepository,
    services.statsCache,
  );

  app.use('/api', apiRouter);
  app.use('/xrpc', xrpcRouter);

  // Sentry error handler - must be after all routes and before other error middleware
  Sentry.setupExpressErrorHandler(app);

  return app;
};
