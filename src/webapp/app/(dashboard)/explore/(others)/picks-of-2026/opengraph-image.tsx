import OpenGraphCard from '@/features/openGraph/components/openGraphCard/OpenGraphCard';
import { PICKS_OF_2026_TAG } from '@/features/collections/lib/picksOf2026';

export const alt = 'Picks of 2026 on Semble';
export const contentType = 'image/png';
export const size = {
  width: 1200,
  height: 630,
};

const VIOLET = '#7950f2'; // violet-6

export default async function Image() {
  return await OpenGraphCard({
    tone: 'violet',
    children: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ fontSize: 32, color: VIOLET, margin: 0 }}>
          #{PICKS_OF_2026_TAG}
        </p>
        <div
          style={{
            display: 'flex',
            gap: 22,
            fontSize: 96,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: '#212529',
          }}
        >
          <span>Picks of</span>
          <span style={{ color: VIOLET }}>2026</span>
        </div>
        <p style={{ fontSize: 36, color: '#495057', margin: 0, marginTop: 8 }}>
          The links that stuck with people this year
        </p>
      </div>
    ),
  });
}
