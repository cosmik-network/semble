import {
  Card,
  Stack,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
} from '@mantine/core';
import type { UrlCardsByUrlTypeRow } from '../types';

/**
 * Horizontal bar chart of URL cards saved by URL type for the network
 * recap. Single series, so a single hue and no legend — the category
 * labels carry identity. Static SVG with native <title> tooltips, same
 * pattern as RecapMonthlyBars.
 */

const LABELS: Record<string, string> = {
  '(none)': 'uncategorized',
};

const W = 640;
const ROW_H = 30;
const BAR_H = 16;
const LABEL_W = 108;
const VALUE_W = 56;
const PAD_X = 8;
// Room between the longest bar and its value label.
const HEADROOM = 10;

const fmt = new Intl.NumberFormat('en-US');

const labelFor = (urlType: string) => LABELS[urlType] ?? urlType;

/** Bar with a rounded right edge only, anchored to the left baseline. */
function barPath(x: number, y: number, w: number, h: number, r = 4) {
  const rr = Math.min(r, w, h / 2);
  return [
    `M${x},${y}`,
    `L${x + w - rr},${y}`,
    `Q${x + w},${y} ${x + w},${y + rr}`,
    `L${x + w},${y + h - rr}`,
    `Q${x + w},${y + h} ${x + w - rr},${y + h}`,
    `L${x},${y + h}`,
    'Z',
  ].join(' ');
}

export default function RecapUrlTypeBars({
  rows,
}: {
  rows: UrlCardsByUrlTypeRow[];
}) {
  const max = Math.max(...rows.map((row) => row.url_cards), 1);
  const plotW = W - LABEL_W - VALUE_W - PAD_X * 2 - HEADROOM;
  const H = rows.length * ROW_H;

  return (
    <Card withBorder radius="lg" p="md">
      <Stack gap="md">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          role="img"
          aria-label="URL cards saved in 2026, by URL type"
        >
          {rows.map((row, i) => {
            const y = i * ROW_H + (ROW_H - BAR_H) / 2;
            const w = (row.url_cards / max) * plotW;
            const label = labelFor(row.url_type);
            return (
              <g key={row.url_type}>
                <title>
                  {`${label}: ${fmt.format(row.url_cards)} cards saved by ${fmt.format(row.distinct_savers)} curators`}
                </title>
                <text
                  x={LABEL_W - 8}
                  y={i * ROW_H + ROW_H / 2}
                  textAnchor="end"
                  dominantBaseline="central"
                  fontSize={11}
                  fill="var(--mantine-color-dimmed)"
                >
                  {label}
                </text>
                {w > 0 && (
                  <path
                    d={barPath(LABEL_W, y, w, BAR_H)}
                    fill="var(--mantine-color-tangerine-6)"
                  />
                )}
                {/* fat invisible hit area covering the full row */}
                <rect
                  x={0}
                  y={i * ROW_H}
                  width={W}
                  height={ROW_H}
                  fill="transparent"
                />
                <text
                  x={LABEL_W + w + HEADROOM}
                  y={i * ROW_H + ROW_H / 2}
                  dominantBaseline="central"
                  fontSize={11}
                  fontWeight={600}
                  fill="var(--mantine-color-text)"
                >
                  {fmt.format(row.url_cards)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Table view — the accessible/relief channel for the chart above */}
        <details>
          <summary>
            <Text component="span" c="dimmed" fz="sm">
              View as table
            </Text>
          </summary>
          <TableScrollContainer minWidth={420} mt="xs">
            <Table fz="sm" highlightOnHover>
              <TableThead>
                <TableTr>
                  <TableTh>URL type</TableTh>
                  <TableTh>Cards saved</TableTh>
                  <TableTh>Curators who saved</TableTh>
                </TableTr>
              </TableThead>
              <TableTbody>
                {rows.map((row) => (
                  <TableTr key={row.url_type}>
                    <TableTd>{labelFor(row.url_type)}</TableTd>
                    <TableTd>{fmt.format(row.url_cards)}</TableTd>
                    <TableTd>{fmt.format(row.distinct_savers)}</TableTd>
                  </TableTr>
                ))}
              </TableTbody>
            </Table>
          </TableScrollContainer>
        </details>
      </Stack>
    </Card>
  );
}
