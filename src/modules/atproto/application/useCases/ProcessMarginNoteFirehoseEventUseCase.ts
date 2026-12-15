import { Result, ok, err } from 'src/shared/core/Result';
import { UseCase } from 'src/shared/core/UseCase';
import { AppError } from 'src/shared/core/AppError';
import { IAtUriResolutionService } from '../../../cards/domain/services/IAtUriResolutionService';
import { PublishedRecordId } from '../../../cards/domain/value-objects/PublishedRecordId';
import { ATUri } from '../../domain/ATUri';
import { AddUrlToLibraryUseCase } from '../../../cards/application/useCases/commands/AddUrlToLibraryUseCase';
import {
  AddAnnotationToLibraryUseCase,
  AnnotationSelectorDTO,
} from '../../../cards/application/useCases/commands/AddAnnotationToLibraryUseCase';
import {
  UpdateAnnotationAssociationsUseCase,
  OperationContext,
} from '../../../cards/application/useCases/commands/UpdateAnnotationAssociationsUseCase';
import { RemoveCardFromLibraryUseCase } from '../../../cards/application/useCases/commands/RemoveCardFromLibraryUseCase';
import { SelectorTypeEnum } from '../../../cards/domain/value-objects/selectors/SelectorType';

// Margin Note Record type definition. The $type is environment-dependent:
// at.margin.note in prod, network.cosmik.{env}.annotation for our own
// dev/local writes — the record shape is identical.
interface MarginNoteSelector {
  type?: string;
  exact?: string;
  prefix?: string;
  suffix?: string;
  refinedBy?: MarginNoteSelector;
  [k: string]: unknown;
}

interface MarginNoteTarget {
  title?: string;
  source: string;
  sourceHash?: string;
  selector?: MarginNoteSelector;
  [k: string]: unknown;
}

interface MarginNoteBody {
  value?: string;
  format?: string;
  [k: string]: unknown;
}

interface MarginNoteRecord {
  $type: string;
  target: MarginNoteTarget;
  createdAt: string;
  modifiedAt?: string;
  motivation?: string;
  body?: MarginNoteBody;
  [k: string]: unknown;
}

// Motivations that represent an annotation anchored to a text selection.
// Our own publisher writes 'commenting' (note present) or 'highlighting'.
const ANNOTATION_MOTIVATIONS = new Set(['highlighting', 'commenting']);

export interface ProcessMarginNoteFirehoseEventDTO {
  atUri: string;
  cid: string | null;
  eventType: 'create' | 'update' | 'delete';
  record?: MarginNoteRecord;
}

const ENABLE_FIREHOSE_LOGGING = true;

export class ProcessMarginNoteFirehoseEventUseCase implements UseCase<
  ProcessMarginNoteFirehoseEventDTO,
  Result<void>
> {
  constructor(
    private atUriResolutionService: IAtUriResolutionService,
    private addUrlToLibraryUseCase: AddUrlToLibraryUseCase,
    private addAnnotationToLibraryUseCase: AddAnnotationToLibraryUseCase,
    private updateAnnotationAssociationsUseCase: UpdateAnnotationAssociationsUseCase,
    private removeCardFromLibraryUseCase: RemoveCardFromLibraryUseCase,
  ) {}

  async execute(
    request: ProcessMarginNoteFirehoseEventDTO,
  ): Promise<Result<void>> {
    try {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.log(
          `[FirehoseWorker] Processing Margin note event: ${request.atUri} (${request.eventType})`,
        );
      }

      switch (request.eventType) {
        case 'create':
          return await this.handleNoteCreate(request);
        case 'update':
          // Annotation note edits mirror through the update path; bookmark
          // updates (and anything else) stay ignored
          if (
            request.record &&
            ANNOTATION_MOTIVATIONS.has(request.record.motivation ?? '')
          ) {
            return await this.handleAnnotationUpdate(request);
          }
          if (ENABLE_FIREHOSE_LOGGING) {
            console.log(
              `[FirehoseWorker] Ignoring Margin note update: ${request.atUri}`,
            );
          }
          return ok(undefined);
        case 'delete':
          return await this.handleNoteDelete(request);
      }

      return ok(undefined);
    } catch (error) {
      return err(AppError.UnexpectedError.create(error));
    }
  }

  private async handleNoteCreate(
    request: ProcessMarginNoteFirehoseEventDTO,
  ): Promise<Result<void>> {
    if (!request.record || !request.cid) {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.warn(
          `[FirehoseWorker] Margin note create event missing record or cid, skipping: ${request.atUri}`,
        );
      }
      return ok(undefined);
    }

    // Route by motivation: 'bookmarking' mirrors as a URL library card,
    // annotation motivations mirror as annotation cards
    if (ANNOTATION_MOTIVATIONS.has(request.record.motivation ?? '')) {
      return await this.handleAnnotationCreate(request);
    }

    if (request.record.motivation !== 'bookmarking') {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.log(
          `[FirehoseWorker] Skipping Margin note with motivation '${request.record.motivation}' (only processing 'bookmarking' and annotation motivations): ${request.atUri}`,
        );
      }
      return ok(undefined);
    }

    try {
      // Parse AT URI to extract curator DID
      const atUriResult = ATUri.create(request.atUri);
      if (atUriResult.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Invalid AT URI format: ${request.atUri} - ${atUriResult.error.message}`,
          );
        }
        return ok(undefined);
      }
      const atUri = atUriResult.value;
      const curatorDid = atUri.did.value;

      // Extract URL from Margin note's 'target.source' field
      const url = request.record.target.source;
      if (!url) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Margin note missing target source URL - user: ${curatorDid}, uri: ${request.atUri}`,
          );
        }
        return ok(undefined);
      }

      // Extract timestamp from AT Protocol record (Margin note has required createdAt)
      const timestamp = new Date(request.record.createdAt);

      const publishedRecordId = PublishedRecordId.create({
        uri: request.atUri,
        cid: request.cid,
      });

      const result = await this.addUrlToLibraryUseCase.execute({
        url: url,
        curatorId: curatorDid,
        publishedRecordId: publishedRecordId,
        viaCardId: undefined, // Margin notes don't have 'via' references
        timestamp: timestamp,
      });

      if (result.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Failed to add Margin note to library - user: ${curatorDid}, uri: ${request.atUri}, error: ${result.error.message}`,
          );
        }
        return ok(undefined);
      }

      if (ENABLE_FIREHOSE_LOGGING) {
        console.log(
          `[FirehoseWorker] Successfully created Margin note - user: ${curatorDid}, cardId: ${result.value.urlCardId}, uri: ${request.atUri}`,
        );
      }

      return ok(undefined);
    } catch (error) {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.error(
          `[FirehoseWorker] Error processing Margin note create event - uri: ${request.atUri}, error: ${error}`,
        );
      }
      return ok(undefined); // Don't fail the firehose processing
    }
  }

  private async handleAnnotationCreate(
    request: ProcessMarginNoteFirehoseEventDTO,
  ): Promise<Result<void>> {
    if (!request.record || !request.cid) {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.warn(
          `[FirehoseWorker] Margin note create event missing record or cid, skipping: ${request.atUri}`,
        );
      }
      return ok(undefined);
    }

    try {
      // Parse AT URI to extract curator DID
      const atUriResult = ATUri.create(request.atUri);
      if (atUriResult.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Invalid AT URI format: ${request.atUri} - ${atUriResult.error.message}`,
          );
        }
        return ok(undefined);
      }
      const curatorDid = atUriResult.value.did.value;

      // Unlike URL cards (one per user+URL), a user can have many annotations
      // on the same URL, so dedup must key on the record itself. If a card
      // already exists for this AT URI it's either our own app's write echoed
      // back through the firehose or an already-processed event — skip both.
      const existingCardIdResult =
        await this.atUriResolutionService.resolveCardId(request.atUri);
      if (existingCardIdResult.isOk() && existingCardIdResult.value) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.log(
            `[FirehoseWorker] Margin note already mirrored as card ${existingCardIdResult.value.getStringValue()}, skipping - user: ${curatorDid}, uri: ${request.atUri}`,
          );
        }
        return ok(undefined);
      }

      const url = request.record.target.source;
      if (!url) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Margin note missing target source URL - user: ${curatorDid}, uri: ${request.atUri}`,
          );
        }
        return ok(undefined);
      }

      const selectors = this.extractTextQuoteSelectors(
        request.record.target.selector,
      );
      if (selectors.length === 0) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Margin note has no TextQuoteSelector to anchor on, skipping - user: ${curatorDid}, uri: ${request.atUri}`,
          );
        }
        return ok(undefined);
      }

      const timestamp = new Date(request.record.createdAt);

      const publishedRecordId = PublishedRecordId.create({
        uri: request.atUri,
        cid: request.cid!,
      });

      const result = await this.addAnnotationToLibraryUseCase.execute({
        url: url,
        selectors: selectors,
        note: request.record.body?.value,
        curatorId: curatorDid,
        publishedRecordId: publishedRecordId,
        timestamp: timestamp,
      });

      if (result.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Failed to add Margin note annotation to library - user: ${curatorDid}, uri: ${request.atUri}, error: ${result.error.message}`,
          );
        }
        return ok(undefined);
      }

      if (ENABLE_FIREHOSE_LOGGING) {
        console.log(
          `[FirehoseWorker] Successfully created annotation card - user: ${curatorDid}, cardId: ${result.value.annotationCardId}, uri: ${request.atUri}`,
        );
      }

      return ok(undefined);
    } catch (error) {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.error(
          `[FirehoseWorker] Error processing Margin note annotation create event - uri: ${request.atUri}, error: ${error}`,
        );
      }
      return ok(undefined); // Don't fail the firehose processing
    }
  }

  // Collects TextQuoteSelectors from the selector chain (a selector may be
  // refined by further selectors, e.g. a FragmentSelector refining a quote).
  // Non-quote selectors can't anchor an annotation card in our domain model,
  // so they're dropped. Capped at the domain's MAX_SELECTORS.
  // The only update we mirror is an edit to the annotation's note — selector
  // changes are not applied. A body that is absent/empty clears the note,
  // which also covers a motivation flip between 'commenting' and
  // 'highlighting' since note presence is the only difference.
  private async handleAnnotationUpdate(
    request: ProcessMarginNoteFirehoseEventDTO,
  ): Promise<Result<void>> {
    if (!request.record || !request.cid) {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.warn(
          `[FirehoseWorker] Margin note update event missing record or cid, skipping: ${request.atUri}`,
        );
      }
      return ok(undefined);
    }

    try {
      // Parse AT URI to extract curator DID
      const atUriResult = ATUri.create(request.atUri);
      if (atUriResult.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Invalid AT URI format: ${request.atUri} - ${atUriResult.error.message}`,
          );
        }
        return ok(undefined);
      }
      const curatorDid = atUriResult.value.did.value;

      // Updates can only apply to an already-mirrored annotation card —
      // for our own app's edits this is the local card and the write is
      // idempotent (the record carries the same note we already stored)
      const cardIdResult = await this.atUriResolutionService.resolveCardId(
        request.atUri,
      );
      if (cardIdResult.isErr() || !cardIdResult.value) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] No card found for Margin note update, skipping - user: ${curatorDid}, uri: ${request.atUri}`,
          );
        }
        return ok(undefined);
      }

      const timestamp = new Date(
        request.record.modifiedAt ?? request.record.createdAt,
      );

      const publishedRecordId = PublishedRecordId.create({
        uri: request.atUri,
        cid: request.cid,
      });

      const result = await this.updateAnnotationAssociationsUseCase.execute({
        cardId: cardIdResult.value.getStringValue(),
        curatorId: curatorDid,
        note: request.record.body?.value ?? '',
        context: OperationContext.FIREHOSE_EVENT,
        publishedRecordIds: {
          annotationCard: publishedRecordId,
        },
        timestamp: timestamp,
      });

      if (result.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Failed to update annotation note - user: ${curatorDid}, cardId: ${cardIdResult.value.getStringValue()}, uri: ${request.atUri}, error: ${result.error.message}`,
          );
        }
        return ok(undefined);
      }

      if (ENABLE_FIREHOSE_LOGGING) {
        console.log(
          `[FirehoseWorker] Successfully updated annotation note - user: ${curatorDid}, cardId: ${result.value.annotationCardId}, uri: ${request.atUri}`,
        );
      }

      return ok(undefined);
    } catch (error) {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.error(
          `[FirehoseWorker] Error processing Margin note update event - uri: ${request.atUri}, error: ${error}`,
        );
      }
      return ok(undefined); // Don't fail the firehose processing
    }
  }

  private extractTextQuoteSelectors(
    selector: MarginNoteSelector | undefined,
  ): AnnotationSelectorDTO[] {
    const selectors: AnnotationSelectorDTO[] = [];
    let current = selector;
    while (current && selectors.length < 4) {
      if (current.type === 'TextQuoteSelector' && current.exact) {
        selectors.push({
          type: SelectorTypeEnum.TEXT_QUOTE,
          exact: current.exact,
          prefix: current.prefix,
          suffix: current.suffix,
        });
      }
      current = current.refinedBy;
    }
    return selectors;
  }

  private async handleNoteDelete(
    request: ProcessMarginNoteFirehoseEventDTO,
  ): Promise<Result<void>> {
    try {
      // Parse AT URI to extract curator DID
      const atUriResult = ATUri.create(request.atUri);
      if (atUriResult.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Invalid AT URI format: ${request.atUri} - ${atUriResult.error.message}`,
          );
        }
        return ok(undefined);
      }
      const curatorDid = atUriResult.value.did.value;

      const cardIdResult = await this.atUriResolutionService.resolveCardId(
        request.atUri,
      );
      if (cardIdResult.isErr()) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.warn(
            `[FirehoseWorker] Failed to resolve Margin note card ID - user: ${curatorDid}, uri: ${request.atUri}, error: ${cardIdResult.error.message}`,
          );
        }
        return ok(undefined);
      }

      if (cardIdResult.value) {
        if (ENABLE_FIREHOSE_LOGGING) {
          console.log(
            `[FirehoseWorker] Margin note deleted externally - user: ${curatorDid}, cardId: ${cardIdResult.value.getStringValue()}, uri: ${request.atUri}`,
          );
        }

        // For delete events, we don't have a record, so no timestamp available
        const publishedRecordId = PublishedRecordId.create({
          uri: request.atUri,
          cid: request.cid || 'deleted',
        });

        const result = await this.removeCardFromLibraryUseCase.execute({
          cardId: cardIdResult.value.getStringValue(),
          curatorId: curatorDid,
          publishedRecordId: publishedRecordId,
        });

        if (result.isErr()) {
          if (ENABLE_FIREHOSE_LOGGING) {
            console.warn(
              `[FirehoseWorker] Failed to remove Margin note from library - user: ${curatorDid}, cardId: ${cardIdResult.value.getStringValue()}, uri: ${request.atUri}, error: ${result.error.message}`,
            );
          }
          return ok(undefined);
        }

        if (ENABLE_FIREHOSE_LOGGING) {
          console.log(
            `[FirehoseWorker] Successfully removed Margin note from library - user: ${curatorDid}, cardId: ${result.value.cardId}, uri: ${request.atUri}`,
          );
        }
      }

      return ok(undefined);
    } catch (error) {
      if (ENABLE_FIREHOSE_LOGGING) {
        console.error(
          `[FirehoseWorker] Error processing Margin note delete event - uri: ${request.atUri}, error: ${error}`,
        );
      }
      return ok(undefined);
    }
  }
}
