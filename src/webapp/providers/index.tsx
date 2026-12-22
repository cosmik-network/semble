'use client';

import { AuthProvider } from '@/hooks/useAuth';
import { HydrationBoundary, type DehydratedState } from '@tanstack/react-query';
import { useEffect } from 'react';
import MantineProvider from './mantine';
import TanStackQueryProvider from './tanstack';
import { NavbarProvider } from './navbar';
import { NavHistoryProvider } from './navHistory';
import { SettingsProvider } from './settings';
import posthog from 'posthog-js';
import { PostHogProvider } from 'posthog-js/react';

interface Props {
  children: React.ReactNode;
  /**
   * Server-dehydrated query cache. Hydrated above AuthProvider so its
   * `['authenticated user']` query sees the session on its very first render
   * instead of starting a client fetch.
   */
  dehydratedState?: DehydratedState;
  initialNavbarDesktopOpened: boolean;
}

export default function Providers(props: Props) {
  useEffect(() => {
    const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_API_KEY;

    if (!posthogKey) {
      console.warn('PostHog key not found in environment variables');
      return;
    }
    if (process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production') {
      return;
    }

    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_API_KEY!, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_API_HOST,
      disable_session_recording: true,
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      person_profiles: 'identified_only',
    });
  }, []);

  return (
    <PostHogProvider client={posthog}>
      <TanStackQueryProvider>
        <HydrationBoundary state={props.dehydratedState}>
          <AuthProvider>
            <MantineProvider>
              <SettingsProvider>
                <NavbarProvider
                  initialDesktopOpened={props.initialNavbarDesktopOpened}
                >
                  <NavHistoryProvider>{props.children}</NavHistoryProvider>
                </NavbarProvider>
              </SettingsProvider>
            </MantineProvider>
          </AuthProvider>
        </HydrationBoundary>
      </TanStackQueryProvider>
    </PostHogProvider>
  );
}
