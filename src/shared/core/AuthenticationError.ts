export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

/**
 * The PDS session could not be used right now, but is not known to be dead
 * (network failure, PDS/auth server outage, lock or metadata fetch failure).
 * Retrying may succeed and re-authenticating would not help, so this maps to
 * a 503 instead of a 401 that logs the user out.
 *
 * Extends AuthenticationError so it propagates through every layer that
 * already forwards PDS auth failures to the controller.
 */
export class PdsUnavailableError extends AuthenticationError {
  constructor(message: string) {
    super(message);
    this.name = 'PdsUnavailableError';
  }
}

/**
 * The PDS rejected a write because the user's session lacks the OAuth scope
 * for it (granted scopes are fixed at sign-in, so a scope added after the
 * user authenticated is missing until they re-authenticate). The session
 * itself is alive: this maps to a 403 with code PDS_SCOPE_MISSING so the
 * frontend can prompt a re-connect, not a logout-inducing 401.
 *
 * Extends AuthenticationError so it propagates through every layer that
 * already forwards PDS auth failures to the controller. Checked before the
 * AuthenticationError branch in Controller.handleError.
 */
export class PdsScopeMissingError extends AuthenticationError {
  constructor(
    message: string,
    /** The scope the PDS demanded, e.g. repo:network.cosmik.card?action=create */
    public readonly scope?: string,
  ) {
    super(message);
    this.name = 'PdsScopeMissingError';
  }
}
