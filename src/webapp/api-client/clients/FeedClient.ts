import { BaseClient } from './BaseClient';
import { unwrap } from '../unwrap';
import {
  GetGemActivityFeedParams,
  GetGlobalFeedParams,
  GetFollowingFeedParams,
  GetBskyFollowingFeedParams,
  GetGlobalFeedResponse,
} from '@semble/types';

export class FeedClient extends BaseClient {
  async getGlobalFeed(
    params?: GetGlobalFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    const res = await this.client.feeds.globalFeed({
      query: {
        page: params?.page,
        limit: params?.limit,
        beforeActivityId: params?.beforeActivityId,
        urlType: params?.urlType,
        source: params?.source,
        activityTypes: params?.activityTypes,
        actorIds: params?.actorIds,
        includeKnownBots: params?.includeKnownBots,
        tags: params?.tags,
        tagMatch: params?.tagMatch,
      },
    });
    return unwrap<GetGlobalFeedResponse>(res);
  }

  async getGemsActivityFeed(
    params?: GetGemActivityFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    const res = await this.client.feeds.gemFeed({
      query: {
        page: params?.page,
        limit: params?.limit,
        urlType: params?.urlType,
        source: params?.source,
        activityTypes: params?.activityTypes,
        includeKnownBots: params?.includeKnownBots,
        tags: params?.tags,
        tagMatch: params?.tagMatch,
      },
    });
    return unwrap<GetGlobalFeedResponse>(res);
  }

  async getFollowingFeed(
    params?: GetFollowingFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    const res = await this.client.feeds.followingFeed({
      query: {
        page: params?.page,
        limit: params?.limit,
        beforeActivityId: params?.beforeActivityId,
        urlType: params?.urlType,
        source: params?.source,
        activityTypes: params?.activityTypes,
        includeKnownBots: params?.includeKnownBots,
        tags: params?.tags,
        tagMatch: params?.tagMatch,
      },
    });
    return unwrap<GetGlobalFeedResponse>(res);
  }

  async getBskyFollowingFeed(
    params?: GetBskyFollowingFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    const res = await this.client.feeds.bskyFollowingFeed({
      query: {
        identifier: params?.identifier,
        page: params?.page,
        limit: params?.limit,
        beforeActivityId: params?.beforeActivityId,
        urlType: params?.urlType,
        source: params?.source,
        activityTypes: params?.activityTypes,
        includeKnownBots: params?.includeKnownBots,
        tags: params?.tags,
        tagMatch: params?.tagMatch,
      },
    });
    return unwrap<GetGlobalFeedResponse>(res);
  }
}
