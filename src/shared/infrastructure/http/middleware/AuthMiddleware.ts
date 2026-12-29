import { Request, Response, NextFunction } from 'express';
import * as Sentry from '@sentry/node';
import { ITokenService } from '../../../../modules/user/application/services/ITokenService';
import { IApiKeyService } from '../../../../modules/user/application/services/IApiKeyService';
import { IApiKeyRepository } from '../../../../modules/user/domain/repositories/IApiKeyRepository';
import type { ApiKeyRecord } from '../../../../modules/user/domain/repositories/IApiKeyRepository';
import { CookieService } from '../services/CookieService';

export type AuthMethod = 'cookie' | 'apiKey' | 'bearer-jwt';

export interface AuthenticatedRequest extends Request {
  did?: string;
  /** Which credential resolved the DID. Unset when unauthenticated. */
  authMethod?: AuthMethod;
}

const API_KEY_PREFIX = 'sk_';

export class AuthMiddleware {
  constructor(
    private tokenService: ITokenService,
    private cookieService: CookieService,
    private apiKeyService: IApiKeyService,
    private apiKeyRepository: IApiKeyRepository,
  ) {}

  /**
   * One "last used" UPDATE per key per minute is plenty for bookkeeping;
   * skipping fresh writes removes a contending UPDATE from every
   * API-key-authenticated request on the shared connection pool
   * (2026-12-28: these UPDATEs were queueing p95 ~5.8s during load).
   */
  private touchLastUsedThrottled(record: ApiKeyRecord): void {
    if (
      record.lastUsedAt &&
      Date.now() - record.lastUsedAt.getTime() < 60_000
    ) {
      return;
    }
    // Fire-and-forget; failure to touch lastUsedAt should not block the request.
    void this.apiKeyRepository.touchLastUsed(record.id, new Date());
  }

  /**
   * Extract bearer token from Authorization header.
   */
  private extractBearer(req: AuthenticatedRequest): string | undefined {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return undefined;
  }

  /**
   * Extract API key from the `x-api-key` header.
   */
  private extractApiKey(req: AuthenticatedRequest): string | undefined {
    const header = req.headers['x-api-key'];
    if (typeof header === 'string' && header.length > 0) return header;
    return undefined;
  }

  /**
   * Resolve the request to a user DID via cookie, JWT bearer, or API key bearer.
   * API key tokens are recognised by their `sk_` prefix. On success, the key's
   * lastUsedAt is updated asynchronously.
   */
  private async resolveDid(req: AuthenticatedRequest): Promise<string | null> {
    const cookieToken = this.cookieService.getAccessToken(req);
    if (cookieToken) {
      const didResult = await this.tokenService.validateToken(cookieToken);
      if (didResult.isOk() && didResult.value) {
        req.authMethod = 'cookie';
        return didResult.value;
      }
    }

    const apiKey = this.extractApiKey(req);
    if (apiKey) {
      const verifyResult = await this.apiKeyService.verify(apiKey);
      if (verifyResult.isErr() || !verifyResult.value) return null;
      const record = verifyResult.value;
      // Fire-and-forget; failure to touch lastUsedAt should not block the request.
      this.touchLastUsedThrottled(record);
      req.authMethod = 'apiKey';
      return record.userDid;
    }

    const bearer = this.extractBearer(req);
    if (!bearer) return null;

    if (bearer.startsWith(API_KEY_PREFIX)) {
      const verifyResult = await this.apiKeyService.verify(bearer);
      if (verifyResult.isErr() || !verifyResult.value) return null;
      const record = verifyResult.value;
      // Fire-and-forget; failure to touch lastUsedAt should not block the request.
      this.touchLastUsedThrottled(record);
      req.authMethod = 'apiKey';
      return record.userDid;
    }

    const didResult = await this.tokenService.validateToken(bearer);
    if (didResult.isOk() && didResult.value) {
      req.authMethod = 'bearer-jwt';
      return didResult.value;
    }
    return null;
  }

  /**
   * Require authentication. Accepts cookie session, JWT bearer, or API key bearer.
   */
  public ensureAuthenticated() {
    return async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const cookieToken = this.cookieService.getAccessToken(req);
        const bearer = this.extractBearer(req);
        const apiKey = this.extractApiKey(req);
        if (!cookieToken && !bearer && !apiKey) {
          res.status(401).json({ message: 'No access token provided' });
          return;
        }

        const did = await this.resolveDid(req);
        if (!did) {
          res.status(401).json({ message: 'Invalid or expired token' });
          return;
        }

        req.did = did;
        Sentry.setUser({ id: did });
        next();
      } catch (error) {
        res.status(500).json({ message: 'Authentication error' });
      }
    };
  }

  /**
   * Optional authentication. Continues even without credentials; attaches did when present.
   */
  public optionalAuth() {
    return async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ) => {
      try {
        const cookieToken = this.cookieService.getAccessToken(req);
        const bearer = this.extractBearer(req);
        const apiKey = this.extractApiKey(req);
        if (!cookieToken && !bearer && !apiKey) return next();

        const did = await this.resolveDid(req);
        if (did) {
          req.did = did;
          Sentry.setUser({ id: did });
        }
        next();
      } catch (error) {
        next();
      }
    };
  }

  /**
   * Require Bearer token authentication only (legacy support). Accepts both
   * JWT and API key bearer tokens.
   */
  public requireBearerAuth() {
    return async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const apiKey = this.extractApiKey(req);
        const bearer = this.extractBearer(req);
        if (!apiKey && !bearer) {
          res.status(401).json({ message: 'No Bearer token provided' });
          return;
        }

        let did: string | null = null;
        if (apiKey) {
          const verifyResult = await this.apiKeyService.verify(apiKey);
          if (verifyResult.isOk() && verifyResult.value) {
            did = verifyResult.value.userDid;
            req.authMethod = 'apiKey';
            this.touchLastUsedThrottled(verifyResult.value);
          }
        } else if (bearer!.startsWith(API_KEY_PREFIX)) {
          const verifyResult = await this.apiKeyService.verify(bearer!);
          if (verifyResult.isOk() && verifyResult.value) {
            did = verifyResult.value.userDid;
            req.authMethod = 'apiKey';
            this.touchLastUsedThrottled(verifyResult.value);
          }
        } else {
          const didResult = await this.tokenService.validateToken(bearer!);
          if (didResult.isOk() && didResult.value) {
            did = didResult.value;
            req.authMethod = 'bearer-jwt';
          }
        }

        if (!did) {
          res.status(401).json({ message: 'Invalid or expired token' });
          return;
        }

        req.did = did;
        Sentry.setUser({ id: did });
        next();
      } catch (error) {
        res.status(500).json({ message: 'Authentication error' });
      }
    };
  }

  /**
   * Require cookie-based authentication only.
   */
  public requireCookieAuth() {
    return async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const token = this.cookieService.getAccessToken(req);

        if (!token) {
          res
            .status(401)
            .json({ message: 'No authentication cookie provided' });
          return;
        }

        const didResult = await this.tokenService.validateToken(token);

        if (didResult.isErr() || !didResult.value) {
          res.status(401).json({ message: 'Invalid or expired token' });
          return;
        }

        req.did = didResult.value;
        req.authMethod = 'cookie';
        Sentry.setUser({ id: didResult.value });
        next();
      } catch (error) {
        res.status(500).json({ message: 'Authentication error' });
      }
    };
  }
}
