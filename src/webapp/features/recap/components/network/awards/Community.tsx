import { formatCount } from '../../../lib/recapText';
import type { NetworkRecap } from '../../../types';
import { Award, AwardGrid, lead, loadTop, onPodium } from './Awards';

export async function loadCommunity(recap: NetworkRecap) {
  const [recommenders, contributors, stewards] = await Promise.all([
    loadTop(recap.topInfluencers, (row) => row.influencer_did),
    loadTop(recap.topCollaborators, (row) => row.collaborator_did),
    loadTop(recap.topCommunityOrganizers, (row) => row.organizer_did),
  ]);
  return { recommenders, contributors, stewards };
}

export type LoadedCommunity = Awaited<ReturnType<typeof loadCommunity>>;

export const hasCommunity = (community: LoadedCommunity) =>
  Object.values(community).some((top) => top.length > 0);

export default function Community(props: { community: LoadedCommunity }) {
  const recommenders = props.community.recommenders.map(({ row, profile }) =>
    onPodium(
      profile,
      row.referrals,
      formatCount(row.referrals),
      `${formatCount(row.referrals)} cards saved by others from their library`,
    ),
  );
  const contributors = props.community.contributors.map(({ row, profile }) =>
    onPodium(
      profile,
      row.contributions,
      formatCount(row.contributions),
      `added ${formatCount(row.contributions)} cards to other people’s open collections`,
    ),
  );
  const stewards = props.community.stewards.map(({ row, profile }) =>
    onPodium(
      profile,
      row.contributions_received,
      formatCount(row.contributions_received),
      `${formatCount(row.contributions_received)} cards added by others to their open collections`,
    ),
  );

  return (
    <AwardGrid>
      {recommenders.length > 0 && (
        <Award
          title="Top recommenders"
          note="Cards others saved after finding them in their library"
          hue="tangerine"
          lede={lead(recommenders, (winner) => (
            <>
              {winner}’s library led others to save {recommenders[0].value}{' '}
              cards
            </>
          ))}
          people={recommenders}
        />
      )}
      {contributors.length > 0 && (
        <Award
          title="Top contributors"
          note="Cards added to other people’s open collections"
          hue="grape"
          lede={lead(contributors, (winner) => (
            <>
              {winner} added {contributors[0].value} cards to other people’s
              open collections
            </>
          ))}
          people={contributors}
        />
      )}
      {stewards.length > 0 && (
        <Award
          title="Top stewards"
          note="Cards others added to their open collections"
          hue="teal"
          lede={lead(stewards, (winner) => (
            <>
              {winner}’s open collections took in {stewards[0].value} cards from
              others
            </>
          ))}
          people={stewards}
        />
      )}
    </AwardGrid>
  );
}
