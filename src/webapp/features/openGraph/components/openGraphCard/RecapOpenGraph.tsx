import { ImageResponse } from 'next/og';
import { truncateText } from '@/lib/utils/text';
import { BG_IMAGE_BASE_64, loadGoogleFont } from '../../lib/utils';
import { size } from './OpenGraphCard';
import { SembleLogoFull } from './SembleLogo';

// The recap's colors, as hex for the image renderer
const INK = '#212529'; // gray-9, the outro's ink
// The ink, see-through, so the sky tints the words between the marks
const FADED = 'rgba(33, 37, 41, 0.55)';
const ACCENT = '#2b8a3e'; // green-9, the recap's "2026"
const MARKS: Record<string, string> = {
  ink: INK,
  grape: '#9c36b5', // grape-8
  green: '#2f9e44', // green-8
  blue: '#1971c2', // blue-8
};

/** Part of a sentence; a marked part stands out in its color. */
export interface Segment {
  text: string;
  mark?: string;
}

interface Props {
  /** Missing when the recap couldn't load, which leaves a generic card. */
  curator?: {
    name: string;
    avatarUrl?: string;
    sentence: Segment[];
  };
}

/** Words of styled runs, so punctuation stays with its word when it wraps. */
function getWords(sentence: Segment[]) {
  const words: Segment[][] = [[]];
  for (const segment of sentence) {
    for (const part of segment.text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) words.push([]);
      else words[words.length - 1].push({ text: part, mark: segment.mark });
    }
  }
  return words.filter((word) => word.length > 0);
}

function Outro(props: { curator: NonNullable<Props['curator']> }) {
  const { curator } = props;
  const length = curator.sentence.reduce((sum, s) => sum + s.text.length, 0);
  const fontSize = length <= 70 ? 64 : length <= 110 ? 54 : 46;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        width: '100%',
        flexGrow: 1,
        gap: 28,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        {curator.avatarUrl && (
          <img
            src={curator.avatarUrl + '@jpeg'}
            width={76}
            height={76}
            alt=""
            style={{
              borderRadius: 18,
              transform: 'rotate(-4deg)',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.12)',
            }}
          />
        )}
        <div
          style={{
            display: 'flex',
            gap: 12,
            fontSize: 40,
            color: INK,
            letterSpacing: '-0.01em',
          }}
        >
          <span>{`${truncateText(curator.name, 24)}’s`}</span>
          <span style={{ color: ACCENT }}>2026</span>
          <span>on Semble</span>
        </div>
      </div>
      {curator.sentence.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            width: '100%',
            columnGap: '0.26em',
            fontSize,
            lineHeight: 1.3,
            letterSpacing: '-0.02em',
            color: FADED,
          }}
        >
          {getWords(curator.sentence).map((word, index) => (
            <span key={index} style={{ display: 'flex' }}>
              {word.map((run, runIndex) => (
                <span
                  key={runIndex}
                  style={run.mark ? { color: MARKS[run.mark] } : undefined}
                >
                  {run.text}
                </span>
              ))}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Generic() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        flexGrow: 1,
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', gap: 16, fontSize: 40, color: INK }}>
        <span style={{ color: ACCENT }}>2026</span>
        <span>on Semble</span>
      </div>
      <span
        style={{
          maxWidth: 900,
          fontSize: 64,
          lineHeight: 1.3,
          letterSpacing: '-0.02em',
          color: FADED,
        }}
      >
        A year of saving and connecting on Semble.
      </span>
    </div>
  );
}

export default async function RecapOpenGraph(props: Props) {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundImage: [
          // lime-5 → lime-3 and green-6; the renderer can't read theme vars
          'radial-gradient(ellipse 95% 50% at 50% 112%, rgba(148, 216, 45, 1), rgba(169, 227, 75, 0.9) 30%, rgba(192, 235, 117, 0.55) 58%, rgba(192, 235, 117, 0) 100%)',
          'radial-gradient(circle at 100% -10%, rgba(64, 192, 87, 0.22), rgba(64, 192, 87, 0) 45%)',
          `url(${BG_IMAGE_BASE_64})`,
        ].join(', '),
        backgroundSize: `${size.width} ${size.height}`,
        display: 'flex',
        flexDirection: 'column',
        padding: '44px 64px 56px',
        fontFamily: 'Hanken Grotesk',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <SembleLogoFull width={170} />
        <span style={{ fontSize: 36, fontWeight: 800, color: ACCENT }}>
          2026 recap
        </span>
      </div>
      {props.curator ? <Outro curator={props.curator} /> : <Generic />}
    </div>,
    {
      ...size,
      fonts: [
        {
          name: 'Hanken Grotesk',
          data: await loadGoogleFont('Hanken Grotesk'),
          style: 'normal',
          weight: 700,
        },
        {
          name: 'Hanken Grotesk',
          data: await loadGoogleFont('Hanken Grotesk', 800),
          style: 'normal',
          weight: 800,
        },
      ],
    },
  );
}
