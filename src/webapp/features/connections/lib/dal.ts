import { NoSessionError } from '@/api-client/errors';
import { verifySessionOnClient, logoutUser } from '@/lib/auth/dal';
import { createSembleClient } from '@/services/client.apiClient';
import {
  GetConnectionsForUrlParams,
  GetConnectionsForAnnotationParams,
  GetConnectionsParams,
  SearchCardsParams,
  ConnectionType,
  UpdateConnectionRequest,
  DeleteConnectionRequest,
} from '@semble/types';
import { cache } from 'react';
import type { ConnectionEndpoint } from './connectionEndpoint';

export const createConnection = cache(
  async (params: {
    source: ConnectionEndpoint;
    target: ConnectionEndpoint;
    connectionType?: ConnectionType;
    note?: string;
  }) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();

    try {
      const response = await client.createConnection({
        sourceType: params.source.type,
        sourceValue: params.source.value,
        targetType: params.target.type,
        targetValue: params.target.value,
        connectionType: params.connectionType,
        note: params.note,
      });
      return response;
    } catch (error) {}
  },
);

export const getConnectionsForUrl = cache(
  async (params: GetConnectionsForUrlParams) => {
    const client = createSembleClient();
    const response = await client.getConnectionsForUrl(params);
    return response;
  },
);

export const getConnectionsForAnnotation = cache(
  async (params: GetConnectionsForAnnotationParams) => {
    const client = createSembleClient();
    const response = await client.getConnectionsForAnnotation(params);
    return response;
  },
);

export const searchUrls = cache(async (params: SearchCardsParams) => {
  const client = createSembleClient();
  const response = await client.searchUrls(params);
  return response;
});

export const updateConnection = cache(
  async (request: UpdateConnectionRequest) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();

    try {
      const response = await client.updateConnection(request);
      return response;
    } catch (error) {
      throw error;
    }
  },
);

export const deleteConnection = cache(
  async (request: DeleteConnectionRequest) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();

    try {
      const response = await client.deleteConnection(request);
      return response;
    } catch (error) {
      throw error;
    }
  },
);

export const getUserConnections = cache(
  async (params: GetConnectionsParams) => {
    const client = createSembleClient();
    const response = await client.getConnections(params);
    return response;
  },
);
