import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createConnection } from '../dal';
import { ConnectionType } from '@semble/types';
import { ConnectionEndpoint } from '../connectionEndpoint';
import { invalidateAfterConnectionCreated } from '../connectionInvalidation';
import posthog from 'posthog-js';
import { ConnectionCreatedEventProperties } from '@/features/analytics/types';
import { shouldCaptureAnalytics } from '@/features/analytics/utils';

export default function useCreateConnection() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (params: {
      source: ConnectionEndpoint;
      target: ConnectionEndpoint;
      connectionType?: ConnectionType;
      note?: string;
      analytics?: ConnectionCreatedEventProperties;
      /** The passages behind any CARD ends, which the endpoints don't name */
      annotationCids?: string[];
    }) => {
      const {
        analytics: _analytics,
        annotationCids: _annotationCids,
        ...request
      } = params;
      return createConnection(request);
    },

    onSuccess: (data, variables) => {
      // The DAL swallows its errors and resolves undefined, so only a returned
      // id means the connection was really created
      if (
        data?.connectionId &&
        variables.analytics &&
        shouldCaptureAnalytics()
      ) {
        posthog.capture('connection_created', variables.analytics);
      }
      invalidateAfterConnectionCreated(queryClient, {
        source: variables.source,
        target: variables.target,
        annotationCids: variables.annotationCids,
      });
    },
  });

  return mutation;
}
