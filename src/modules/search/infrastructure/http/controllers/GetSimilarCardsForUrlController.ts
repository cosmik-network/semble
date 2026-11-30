import { Controller } from '../../../../../shared/infrastructure/http/Controller';
import { Response } from 'express';
import { GetSimilarCardsForUrlUseCase } from '../../../application/useCases/queries/GetSimilarCardsForUrlUseCase';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/http/middleware/AuthMiddleware';

export class GetSimilarCardsForUrlController extends Controller {
  constructor(
    private getSimilarCardsForUrlUseCase: GetSimilarCardsForUrlUseCase,
  ) {
    super();
  }

  async executeImpl(req: AuthenticatedRequest, res: Response): Promise<any> {
    try {
      const { url, page, limit, threshold, urlType, cardType } = req.query;

      if (!url || typeof url !== 'string') {
        return this.fail(res, 'URL parameter is required');
      }

      const result = await this.getSimilarCardsForUrlUseCase.execute({
        url,
        callingUserId: req.did, // Pass through the authenticated user's DID
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
        threshold: threshold ? parseFloat(threshold as string) : undefined,
        urlType: urlType as string | undefined,
        cardType: cardType as 'URL' | 'ANNOTATION' | undefined,
      });

      if (result.isErr()) {
        return this.fail(res, result.error);
      }

      return this.ok(res, result.value);
    } catch (error: any) {
      return this.fail(res, error);
    }
  }
}
