'use client';

import {
  QueryClient,
  QueryClientProvider,
  environmentManager,
} from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { Button, Stack, Text } from '@mantine/core';
import { BsExclamation } from 'react-icons/bs';
import { ApiError } from '@/api-client/errors';
import { getCachedSessionUser, logoutUser } from '@/lib/auth/dal';
import { getLoginPathWithRedirect } from '@/lib/auth/redirect';
import { createSembleClient } from '@/services/client.apiClient';
import { makeQueryClient } from '@/lib/queryClient';

// Fixed id so several requests failing together show a single notice.
const PDS_UNAVAILABLE_NOTIFICATION_ID = 'pds-unavailable';
const PDS_SCOPE_MISSING_NOTIFICATION_ID = 'pds-scope-missing';

// The scope from the most recent PDS_SCOPE_MISSING error, so the
// notification can be re-rendered (e.g. into its loading state) without it.
let lastMissingScope: string | undefined;

function scopeMissingNotification(
  scope: string | undefined,
  reconnecting: boolean,
) {
  return {
    id: PDS_SCOPE_MISSING_NOTIFICATION_ID,
    color: 'red' as const,
    title: 'Reconnect needed',
    message: (
      <Stack gap="xs" mt={4}>
        <Text fz="sm">
          Semble needs a permission your account hasn’t granted yet.
        </Text>
        {scope && (
          <Text fz="xs" c="dimmed" ff="monospace">
            {scope}
          </Text>
        )}
        <Button
          size="xs"
          color="red"
          loading={reconnecting}
          onClick={() => void reconnectToGrantMissingScope()}
        >
          Reconnect
        </Button>
      </Stack>
    ),
    position: 'top-center' as const,
    autoClose: false,
    withCloseButton: true,
    icon: <BsExclamation />,
  };
}

/**
 * Starts the OAuth flow directly with the signed-in user's handle, skipping
 * the login page's handle form (we already know the handle). The redirect
 * baked into the OAuth state returns them to the page they were on.
 */
async function reconnectToGrantMissingScope() {
  const handle = getCachedSessionUser()?.handle;
  const returnTo = `${window.location.pathname}${window.location.search}`;
  if (!handle) {
    // Session memo is cold — no handle on hand. The login page asks for it.
    window.location.href = getLoginPathWithRedirect(returnTo);
    return;
  }
  // Awaiting the auth URL can take a moment (handle resolution + client
  // metadata) — put the notice into its loading state for the duration.
  notifications.update(scopeMissingNotification(lastMissingScope, true));
  try {
    const client = createSembleClient();
    const { authUrl } = await client.initiateOAuthSignIn({
      handle,
      redirect: returnTo,
    });
    window.location.assign(authUrl);
  } catch {
    notifications.update(scopeMissingNotification(lastMissingScope, false));
    notifications.show({
      color: 'red',
      title: 'Couldn’t start reconnection',
      message: 'Please log out and sign back in to enable this feature.',
      position: 'top-center',
      autoClose: 10000,
      withCloseButton: true,
      icon: <BsExclamation />,
    });
  }
}

function handleAuthError(error: unknown) {
  if (!(error instanceof ApiError)) return;

  if (error.statusCode === 401) {
    logoutUser(error);
    return;
  }

  // The backend couldn't use the user's PDS session right now but doesn't
  // consider it dead, so they stay signed in. Shown alongside the action's
  // own error toast to explain what to do about it.
  if (error.code === 'PDS_UNAVAILABLE') {
    notifications.show({
      id: PDS_UNAVAILABLE_NOTIFICATION_ID,
      color: 'red',
      title: 'Couldn’t reach your PDS',
      message:
        'Please try again in a moment. If this keeps happening, log out and back in.',
      position: 'top-center',
      autoClose: 10000,
      withCloseButton: true,
      icon: <BsExclamation />,
    });
  }

  // The PDS refused the write because the user's session predates a newly
  // required permission (scopes are granted only at sign-in). They stay
  // signed in; the button re-runs the OAuth flow, which grants the scope.
  // No auto-close: the notice carries the recovery action.
  if (error.code === 'PDS_SCOPE_MISSING') {
    lastMissingScope = error.scope;
    notifications.show(scopeMissingNotification(error.scope, false));
  }
}

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient() {
  if (environmentManager.isServer()) {
    // Server: always make a new query client
    return makeQueryClient(handleAuthError);
  } else {
    // Browser: make a new query client if we don't already have one
    // This is very important, so we don't re-make a new client if React
    // suspends during the initial render. This may not be needed if we
    // have a suspense boundary BELOW the creation of the query client
    if (!browserQueryClient)
      browserQueryClient = makeQueryClient(handleAuthError);
    return browserQueryClient;
  }
}

interface Props {
  children: React.ReactNode;
}
export default function TanStackQueryProvider(props: Props) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      {props.children}
    </QueryClientProvider>
  );
}
