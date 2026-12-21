import { Response } from 'express';
import { z } from 'zod';
import { GetGlobalFeedUseCase } from '../../../application/useCases/queries/GetGlobalFeedUseCase';
import { Controller } from 'src/shared/infrastructure/http/Controller';
import { AuthenticatedRequest } from 'src/shared/infrastructure/http/middleware/AuthMiddleware';
import { GetGlobalFeedResponse, ActivitySource } from '@semble/types';

// Zod schema for request validation
const querySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  beforeActivityId: z.string().optional(),
  urlType: z.string().optional(),
  source: z.nativeEnum(ActivitySource).optional(),
  activityTypes: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      return Array.isArray(val) ? val : [val];
    }),
  actorIds: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      return Array.isArray(val) ? val : [val];
    }),
  includeKnownBots: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((val) => {
      if (val === undefined) return false; // Default to false
      if (typeof val === 'boolean') return val;
      return val === 'true'; // Convert string to boolean
    }),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      return Array.isArray(val) ? val : [val];
    }),
  tagMatch: z.enum(['ANY', 'ALL']).optional(),
});

export class GetGlobalFeedController extends Controller {
  constructor(private getGlobalFeedUseCase: GetGlobalFeedUseCase) {
    super();
  }

  async executeImpl(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
      // Validate request with Zod
      const validation = querySchema.safeParse(req.query);
      if (!validation.success) {
        return this.badRequest(res, JSON.stringify(validation.error.format()));
      }

      const params = validation.data;
      const callerDid = req.did;

      const result = await this.getGlobalFeedUseCase.execute({
        callingUserId: callerDid,
        page: params.page || 1,
        limit: params.limit || 20,
        beforeActivityId: params.beforeActivityId,
        urlType: params.urlType,
        source: params.source,
        activityTypes: params.activityTypes,
        actorIds: params.actorIds,
        includeKnownBots: params.includeKnownBots,
        // Kill switch (2026-12-18 DB saturation incident): tag filtering is
        // disabled at the API boundary. tags/tagMatch are still parsed so
        // clients get valid responses, but they are never forwarded, so no
        // tag-resolution queries reach the DB. Revert alongside the
        // tagged-collection feed filter work.
      });

      if (result.isErr()) {
        return this.fail(res, result.error.message);
      }

      return this.ok<GetGlobalFeedResponse>(res, result.value);
    } catch (error) {
      return this.fail(res, 'An unexpected error occurred');
    }
  }
}
