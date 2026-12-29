import { AtpAgent } from '@atproto/api';
import { IdResolver } from '@atproto/identity';
import { fetchWithTimeout } from './timeoutFetch';

// Same cap as ATProtoIdentityResolutionService's resolver: PLC/handle
// lookups must fail fast when the identity upstream is degraded.
const PDS_RESOLVER_TIMEOUT_MS = 3_000;

export async function createPdsAgent(identifier: string) {
  const resolver = new IdResolver({ timeout: PDS_RESOLVER_TIMEOUT_MS });
  const did = identifier.startsWith('did:')
    ? identifier
    : await resolver.handle.resolve(identifier);
  if (!did) throw new Error('Could not resolve account handle');
  const identity = await resolver.did.resolveAtprotoData(did);
  const endpoint = new URL(identity.pds);
  if (
    endpoint.protocol !== 'https:' ||
    endpoint.username ||
    endpoint.password
  ) {
    throw new Error(
      'Account PDS must be an HTTPS endpoint without credentials',
    );
  }
  // Without an explicit fetch, resumeSession/session calls hang for minutes
  // against a degraded PDS — the 2026-12-28 outage wedge.
  return {
    did,
    agent: new AtpAgent({ service: endpoint, fetch: fetchWithTimeout }),
  };
}
