import { Result } from 'src/shared/core/Result';
import { DID } from '../../domain/DID';
import { DIDOrHandle } from '../../domain/DIDOrHandle';
import { ATProtoIdentityResolutionService } from './ATProtoIdentityResolutionService';

/**
 * For mock auth. The mock accounts' handles exist on the real network, so a
 * DNS lookup would answer with a stranger's DID instead of the mock one.
 */
export class FakeAccountIdentityResolutionService extends ATProtoIdentityResolutionService {
  async resolveToDID(identifier: DIDOrHandle): Promise<Result<DID>> {
    const did = this.getMockDid(identifier.getHandle()?.value);
    return did ? DID.create(did) : super.resolveToDID(identifier);
  }

  private getMockDid(handle?: string): string | undefined {
    switch (handle) {
      case process.env.BSKY_HANDLE_1 || 'alice.bsky.social':
        return process.env.BSKY_DID_1 || 'did:plc:mock123';
      case process.env.BSKY_HANDLE_2 || 'bob.bsky.social':
        return process.env.BSKY_DID_2 || 'did:plc:mock456';
      default:
        return undefined;
    }
  }
}
