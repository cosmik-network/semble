import RecapOpenGraph, {
  type Segment,
} from '@/features/openGraph/components/openGraphCard/RecapOpenGraph';
import { networkTotals } from '@/features/recap/lib/networkRecapData';
import { formatCount } from '@/features/recap/lib/recapText';

const totals = networkTotals;
const sentence: Segment[] = [
  { text: formatCount(totals.cardsSaved), mark: 'ink' },
  { text: ' cards, ' },
  { text: formatCount(totals.collectionsCreated), mark: 'grape' },
  { text: ' collections and ' },
  { text: formatCount(totals.connectionsCreated), mark: 'green' },
  { text: ' connections. ' },
  { text: formatCount(totals.usersFirstLinked), mark: 'ink' },
  { text: ' curators joined Semble.' },
];

export const alt = `Everyone’s 2026 on Semble: ${sentence.map((segment) => segment.text).join('')}`;
export const contentType = 'image/png';
export const size = {
  width: 1200,
  height: 630,
};

export default async function Image() {
  return await RecapOpenGraph({ network: sentence });
}
