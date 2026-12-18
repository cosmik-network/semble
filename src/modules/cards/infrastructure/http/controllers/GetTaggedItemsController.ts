import { Controller } from '../../../../../shared/infrastructure/http/Controller';
import { Response } from 'express';
import {
  GetTaggedItemsUseCase,
  ValidationError,
} from '../../../application/useCases/queries/GetTaggedItemsUseCase';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/http/middleware/AuthMiddleware';
import { TaggedItemType } from '@semble/types';

export class GetTaggedItemsController extends Controller {
  constructor(private getTaggedItemsUseCase: GetTaggedItemsUseCase) {
    super();
  }

  async executeImpl(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
      const tag = req.query.tag as string | undefined;
      if (!tag) {
        return this.badRequest(res, 'Tag is required');
      }

      const itemType = req.query.itemType as TaggedItemType | undefined;
      const user = req.query.user as string | undefined;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit
        ? parseInt(req.query.limit as string, 10)
        : 20;

      // Kill switch (2026-12-18 DB saturation incident): pg_stat_monitor
      // showed getTaggedCards + its COUNT twin running 13-16s regex scans of
      // cards per request from this endpoint. Return an empty page without
      // touching the use case so no tag query reaches the DB. Clients render
      // their empty states. Revert alongside the feed-filter kill switch.
      return this.ok(res, {
        pagination: {
          currentPage: page,
          totalPages: 0,
          totalCount: 0,
          hasMore: false,
        },
      });
    } catch (error: any) {
      return this.handleError(res, error);
    }
  }
}
