import {
  Card,
  SimpleGrid,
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
import type { MonthlyRollupRow } from '../types';

/**
 * Small-multiple monthly bar charts for the network recap. One metric per
 * chart (the scales differ too much to share an axis), rendered as static
 * SVG with native <title> tooltips — no client JS needed.
 */

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

interface Metric {
  key: keyof Omit<MonthlyRollupRow, 'month'>;
  label: string;
  unit: string;
  color: string;
}

// One hue per metric, fixed order — color follows the metric, and each
// chart is single-series so its title (not color) carries identity.
const METRICS: Metric[] = [
  {
    key: 'cards_saved',
    label: 'Cards saved',
    unit: 'cards',
    color: 'var(--mantine-color-tangerine-7)',
  },
  {
    key: 'collections_created',
    label: 'Collections created',
    unit: 'collections',
    color: 'var(--mantine-color-blue-8)',
  },
  {
    key: 'connections_created',
    label: 'Connections created',
    unit: 'connections',
    color: 'var(--mantine-color-grape-7)',
  },
  {
    key: 'follows_total',
    label: 'Follows',
    unit: 'follows',
    color: 'var(--mantine-color-teal-8)',
  },
  {
    key: 'users_first_linked',
    label: 'Curators who joined',
    unit: 'curators',
    color: 'var(--mantine-color-indigo-6)',
  },
];

// Drawn close to the size it is shown at, so its labels stay readable on a phone
const W = 320;
const H = 130;
const PAD_X = 8;
const BASELINE = 100;
const PLOT_H = 84;
const BAR_GAP = 6;
const BAR_W = (W - PAD_X * 2 - BAR_GAP * 11) / 12;

const fmt = new Intl.NumberFormat('en-US');

/** Bar with a rounded top edge only, anchored to the baseline. */
function barPath(x: number, y: number, w: number, h: number, r = 4) {
  const rr = Math.min(r, h, w / 2);
  return [
    `M${x},${y + h}`,
    `L${x},${y + rr}`,
    `Q${x},${y} ${x + rr},${y}`,
    `L${x + w - rr},${y}`,
    `Q${x + w},${y} ${x + w},${y + rr}`,
    `L${x + w},${y + h}`,
    'Z',
  ].join(' ');
}

function MonthlyChart({
  rows,
  metric,
}: {
  rows: MonthlyRollupRow[];
  metric: Metric;
}) {
  const values = rows.map((row) => row[metric.key]);
  const max = Math.max(...values, 1);
  const peakIdx = values.indexOf(max);
  // Leave a little headroom above the tallest bar for its direct label.
  const scale = (v: number) => (v / max) * (PLOT_H - 14);

  return (
    <Stack gap="xxs">
      <Text c="dimmed" fz="sm" fw={600}>
        {metric.label}
      </Text>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label={`${metric.label} per month, 2026`}
      >
        <line
          x1={0}
          y1={BASELINE}
          x2={W}
          y2={BASELINE}
          stroke="var(--mantine-color-default-border)"
          strokeWidth={1}
        />
        {rows.map((row, i) => {
          const value = row[metric.key];
          const h = scale(value);
          const x = PAD_X + i * (BAR_W + BAR_GAP);
          const monthName = MONTHS[Number(row.month.slice(5, 7)) - 1];
          return (
            <g key={row.month}>
              <title>
                {`${monthName} 2026: ${fmt.format(value)} ${metric.unit}`}
              </title>
              {h > 0 && (
                <path
                  d={barPath(x, BASELINE - h, BAR_W, h)}
                  fill={metric.color}
                />
              )}
              {/* fat invisible hit area covering the full column */}
              <rect
                x={x - BAR_GAP / 2}
                y={0}
                width={BAR_W + BAR_GAP}
                height={H}
                fill="transparent"
              />
              <text
                x={x + BAR_W / 2}
                y={BASELINE + 14}
                textAnchor="middle"
                fontSize={12}
                fill="var(--mantine-color-dimmed)"
              >
                {monthName[0]}
              </text>
              {i === peakIdx && (
                <text
                  x={x + BAR_W / 2}
                  y={BASELINE - h - 5}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill="var(--mantine-color-text)"
                >
                  {fmt.format(value)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </Stack>
  );
}

export default function RecapMonthlyBars({
  rows,
}: {
  rows: MonthlyRollupRow[];
}) {
  return (
    <Card withBorder radius="lg" p="md">
      <Stack gap="md">
        <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="lg">
          {METRICS.map((metric) => (
            <MonthlyChart key={metric.key} rows={rows} metric={metric} />
          ))}
        </SimpleGrid>

        {/* Table view — the accessible/relief channel for the chart above */}
        <details>
          <summary>
            <Text component="span" c="dimmed" fz="sm">
              View as table
            </Text>
          </summary>
          <TableScrollContainer minWidth={560} mt="xs">
            <Table fz="sm" tabularNums highlightOnHover>
              <TableThead>
                <TableTr>
                  <TableTh>Month</TableTh>
                  {METRICS.map((metric) => (
                    <TableTh key={metric.key}>{metric.label}</TableTh>
                  ))}
                </TableTr>
              </TableThead>
              <TableTbody>
                {rows.map((row) => (
                  <TableTr key={row.month}>
                    <TableTd>
                      {MONTHS[Number(row.month.slice(5, 7)) - 1]}{' '}
                      {row.month.slice(0, 4)}
                    </TableTd>
                    {METRICS.map((metric) => (
                      <TableTd key={metric.key}>
                        {fmt.format(row[metric.key])}
                      </TableTd>
                    ))}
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
