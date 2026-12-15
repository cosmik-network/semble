import OpenGraphCard from './OpenGraphCard';
import { abbreviateNumber, excerpt, truncateText } from '@/lib/utils/text';

interface Props {
  exact: string;
  domain: string;
  sourceTitle?: string;
  favicon: string | null;
  libraryCount: number;
  noteCount: number;
}

const MARK_BG = '#fff3bf';
const LABEL = '#74b816';
// Longer passages shrink and run onto more lines, filling the space under
// the logo; past this they're clipped with an ellipsis
const MAX_PASSAGE_LENGTH = 370;
const MAX_LINES = 6;
const LINE_HEIGHT = 1.25;
const ROW_GAP = 0.1;

function passageFontSize(length: number) {
  if (length <= 80) return 52;
  if (length <= 160) return 42;
  if (length <= 280) return 36;
  return 32;
}

function clipPassage(text: string, maxLength: number) {
  const clipped = excerpt(text, maxLength);
  if (clipped === text) return text;
  const lastSpace = clipped.lastIndexOf(' ');
  return lastSpace > maxLength / 2
    ? `${clipped.slice(0, lastSpace).replace(/[\s,;:.]+$/, '')}…`
    : clipped;
}

function Stat(props: {
  icon: React.ReactElement;
  count: number;
  label: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {props.icon}
      <p style={{ fontSize: 28, lineHeight: 1, color: '#495057', margin: 0 }}>
        {abbreviateNumber(props.count)}
      </p>
      <p style={{ fontSize: 28, lineHeight: 1, color: '#868e96', margin: 0 }}>
        {props.label}
      </p>
    </div>
  );
}

export default async function AnnotationOpenGraph(props: Props) {
  const passage = clipPassage(props.exact, MAX_PASSAGE_LENGTH);
  const fontSize = passageFontSize(passage.length);

  return await OpenGraphCard({
    children: (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* LuHighlighter icon */}
          <svg
            viewBox="0 0 24 24"
            width="28"
            height="28"
            fill="none"
            stroke={LABEL}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="m9 11-6 6v3h9l3-3" />
            <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />
          </svg>
          <p style={{ fontSize: 28, lineHeight: 1.2, color: LABEL, margin: 0 }}>
            Annotation
          </p>
        </div>

        {/* satori paints a span background as one box, so highlight per word */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            rowGap: fontSize * ROW_GAP,
            maxWidth: 1080,
            maxHeight: fontSize * (LINE_HEIGHT + ROW_GAP) * MAX_LINES,
            overflow: 'hidden',
            fontSize,
            lineHeight: LINE_HEIGHT,
            color: '#343A40',
          }}
        >
          {passage.split(/\s+/).map((word, i) => (
            <span
              key={i}
              style={{
                backgroundColor: MARK_BG,
                padding: `0 ${fontSize * 0.14}px`,
              }}
            >
              {word}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {props.favicon && (
            <img
              src={props.favicon}
              width={36}
              height={36}
              alt=""
              style={{
                borderRadius: 8,
                flexShrink: 0,
                border: '1px solid #dee2e6',
              }}
            />
          )}
          <p
            style={{
              fontSize: 30,
              lineHeight: 1.2,
              color: '#23AFED',
              margin: 0,
              minWidth: 0,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
              maxWidth: 1000,
            }}
          >
            {props.sourceTitle
              ? `${truncateText(props.sourceTitle, 55)} · ${props.domain}`
              : props.domain}
          </p>
        </div>

        {(props.libraryCount > 0 || props.noteCount > 0) && (
          <div style={{ display: 'flex', gap: 40 }}>
            {props.libraryCount > 0 && (
              <Stat
                count={props.libraryCount}
                label={props.libraryCount === 1 ? 'save' : 'saves'}
                icon={
                  // MdOutlinePeopleAlt icon
                  <svg
                    viewBox="0 0 24 24"
                    width="36"
                    height="36"
                    fill="#15aabf"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M16.67 13.13C18.04 14.06 19 15.32 19 17v3h4v-3c0-2.18-3.57-3.47-6.33-3.87zM15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4c-.47 0-.91.1-1.33.24a5.98 5.98 0 0 1 0 7.52c.42.14.86.24 1.33.24zM9 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0-6c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zM9 13c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4zm6 5H3v-.99C3.2 16.29 6.3 15 9 15s5.8 1.29 6 2v1z" />
                  </svg>
                }
              />
            )}
            {props.noteCount > 0 && (
              <Stat
                count={props.noteCount}
                label={props.noteCount === 1 ? 'note' : 'notes'}
                icon={
                  // FaRegNoteSticky icon
                  <svg
                    viewBox="0 0 448 512"
                    width="24.5"
                    height="28"
                    fill="#15aabf"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M64 80c-8.8 0-16 7.2-16 16l0 320c0 8.8 7.2 16 16 16l224 0 0-80c0-17.7 14.3-32 32-32l80 0 0-224c0-8.8-7.2-16-16-16L64 80zM288 480L64 480c-35.3 0-64-28.7-64-64L0 96C0 60.7 28.7 32 64 32l320 0c35.3 0 64 28.7 64 64l0 224 0 5.5c0 17-6.7 33.3-18.7 45.3l-90.5 90.5c-12 12-28.3 18.7-45.3 18.7l-5.5 0z" />
                  </svg>
                }
              />
            )}
          </div>
        )}
      </div>
    ),
  });
}
