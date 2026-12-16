'use client';

import { type CSSProperties, useState } from 'react';
import { Image, Text } from '@mantine/core';
import { useElementSize, useInViewport, useMergedRef } from '@mantine/hooks';
import { LinkAnchor } from '@/components/link/MantineLink';
import { getDisplayUrl, getDomain, getSembleHref } from '@/lib/utils/link';
import { formatCount, getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import useLinkPreviews from '../../lib/useLinkPreviews';
import classes from './FirstLinks.module.css';

interface Rect {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Share of the board the smallest tile keeps, so its words still fit */
const FLOOR = 0.08;
/** Below this the board stacks into full-width rows */
const NARROW = 560;
const GAP = 10;

/** In rem, matching FirstLinks.module.css */
const METRICS = {
  rowMin: 9.375,
  rowMax: 18.75,
  pad: 0.75,
  stackGap: 0.75,
  thumbGap: 1,
  siteLine: 1.25,
  titleLine: 1.4,
  titleChar: 0.5625,
  descriptionLine: 1.25,
  labelLine: 1.225,
  labelChar: 0.475,
};
type Metrics = typeof METRICS;

const inPx = (rem: number): Metrics =>
  Object.fromEntries(
    Object.entries(METRICS).map(([key, value]) => [key, value * rem]),
  ) as Metrics;

/** How far a row of areas strays from square, laid along `side` */
function worst(row: number[], side: number) {
  const sum = row.reduce((total, area) => total + area, 0);
  const most = Math.max(...row);
  const least = Math.min(...row);
  return Math.max(
    (side * side * most) / (sum * sum),
    (sum * sum) / (side * side * least),
  );
}

/** Squarified treemap: areas, largest first, as near-square tiles */
export function squarify(areas: number[], width: number, height: number) {
  const rects: Rect[] = [];
  let x = 0;
  let y = 0;
  let w = width;
  let h = height;
  let row: number[] = [];
  let next = 0;

  const place = () => {
    const sum = row.reduce((total, area) => total + area, 0);
    const first = next - row.length;
    if (w >= h) {
      const across = sum / h;
      let top = y;
      row.forEach((area, offset) => {
        const down = area / across;
        rects.push({ index: first + offset, x, y: top, w: across, h: down });
        top += down;
      });
      x += across;
      w -= across;
    } else {
      const down = sum / w;
      let left = x;
      row.forEach((area, offset) => {
        const across = area / down;
        rects.push({ index: first + offset, x: left, y, w: across, h: down });
        left += across;
      });
      y += down;
      h -= down;
    }
    row = [];
  };

  while (next < areas.length) {
    const area = areas[next];
    const side = Math.min(w, h);
    if (!row.length || worst([...row, area], side) <= worst(row, side)) {
      row.push(area);
      next++;
    } else {
      place();
    }
  }
  if (row.length) place();
  return rects;
}

function stack(counts: number[], width: number, m: Metrics) {
  const least = Math.min(...counts);
  const spread = Math.max(...counts) - least;
  let y = 0;
  return counts.map((count, index) => {
    const share = spread ? (count - least) / spread : 0;
    const h = m.rowMin + share * (m.rowMax - m.rowMin);
    const rect = { index, x: 0, y, w: width, h };
    y += h;
    return rect;
  });
}

function getRects(counts: number[], width: number, m: Metrics) {
  if (width < NARROW) {
    const rects = stack(counts, width, m);
    return { rects, height: rects.reduce((sum, rect) => sum + rect.h, 0) };
  }
  const height = width * 0.62;
  const total = counts.reduce((sum, count) => sum + count, 0);
  const weights = counts.map((count) => Math.max(count, total * FLOOR));
  const perWeight =
    (width * height) / weights.reduce((sum, weight) => sum + weight, 0);
  const areas = weights.map((weight) => weight * perWeight);
  return { rects: squarify(areas, width, height), height };
}

/** Whole lines of each text that fit in a tile, so none is cut mid-line */
function fit(
  rect: Rect,
  text: { title: string; label: string; description?: string; image: boolean },
  m: Metrics,
) {
  const w = rect.w - GAP - m.pad * 2;
  const h = rect.h - GAP - m.pad * 2;
  const countSize = Math.min(88, Math.max(28, Math.min(w, h) * 0.26));
  const labelLines = text.label.length * m.labelChar > w ? 2 : 1;
  const thumb = !text.image || w < 224 || h < 120 ? 0 : h >= 192 ? 72 : 48;
  const textW = w - (thumb ? thumb + m.thumbGap : 0);

  const room =
    h - countSize - 4 - labelLines * m.labelLine - m.stackGap - m.siteLine;
  const wanted = Math.ceil((text.title.length * m.titleChar) / textW);
  const titleLines = Math.max(
    0,
    Math.min(4, wanted, Math.floor(room / m.titleLine)),
  );
  const left = room - titleLines * m.titleLine - 8;
  const descriptionLines = text.description
    ? Math.min(3, Math.floor(left / m.descriptionLine))
    : 0;

  return {
    countSize,
    thumb,
    titleLines,
    descriptionLines: descriptionLines >= 2 ? descriptionLines : 0,
  };
}

/** Their links as a treemap, each tile as big as the crowd that followed */
export default function FirstLinks(props: RecapPartProps) {
  const links = props.recap.firstLinks;
  const previews = useLinkPreviews(links);
  const subject = getSubject(props.recap.profile, props.isOwner);

  const { ref: sizeRef, width } = useElementSize();
  const { ref: viewRef, inViewport } = useInViewport();
  const ref = useMergedRef(sizeRef, viewRef);
  const [shown, setShown] = useState(false);
  if (inViewport && !shown) setShown(true);
  const [broken, setBroken] = useState<string[]>([]);
  // Follows the reader's browser font size
  const [metrics] = useState(() =>
    inPx(
      typeof document === 'undefined'
        ? 16
        : parseFloat(getComputedStyle(document.documentElement).fontSize),
    ),
  );

  const { rects, height } = width
    ? getRects(
        links.map((link) => link.count),
        width,
        metrics,
      )
    : { rects: [], height: 0 };

  return (
    <div className={classes.tray}>
      <ol
        ref={ref}
        className={classes.board}
        data-shown={shown || undefined}
        data-measured={height > 0 || undefined}
        style={{ height: height || undefined }}
      >
        {rects.map((rect) => {
          const link = links[rect.index];
          const metadata = previews[rect.index].data?.metadata;
          const title = metadata?.title || getDisplayUrl(link.url);
          const domain = getDomain(link.url).replace(/^www\./, '');
          const image =
            metadata?.imageUrl && !broken.includes(link.url)
              ? metadata.imageUrl
              : undefined;
          const label = `${link.count === 1 ? 'person' : 'people'} found it after ${subject.object}`;
          const layout = fit(
            rect,
            {
              title,
              label,
              description: metadata?.description,
              image: Boolean(image),
            },
            metrics,
          );
          return (
            <li
              key={link.url}
              className={classes.tile}
              style={
                {
                  left: rect.x + GAP / 2,
                  top: rect.y + GAP / 2,
                  width: rect.w - GAP,
                  height: rect.h - GAP,
                  '--delay': `${rect.index * 100}ms`,
                  '--count-size': `${layout.countSize}px`,
                  '--thumb': `${layout.thumb}px`,
                } as CSSProperties
              }
            >
              <LinkAnchor
                href={getSembleHref(link.url)}
                c="inherit"
                underline="never"
                className={classes.link}
              >
                <span className={classes.head}>
                  <span className={classes.text}>
                    <Text span c="gray" className={classes.site}>
                      {domain}
                    </Text>
                    <Text
                      span
                      fw={500}
                      c="bright"
                      className={classes.title}
                      data-hidden={!layout.titleLines || undefined}
                      style={{ WebkitLineClamp: layout.titleLines || 1 }}
                    >
                      {title}
                    </Text>
                    {layout.descriptionLines > 0 && (
                      <Text
                        span
                        c="gray"
                        className={classes.description}
                        style={{ WebkitLineClamp: layout.descriptionLines }}
                      >
                        {metadata?.description}
                      </Text>
                    )}
                  </span>
                  {image && layout.thumb > 0 && (
                    <Image
                      src={image}
                      alt=""
                      loading="lazy"
                      className={classes.thumb}
                      onError={() => setBroken((urls) => [...urls, link.url])}
                    />
                  )}
                </span>

                <span className={classes.count}>
                  <span className={classes.countValue}>
                    {formatCount(link.count)}
                  </span>
                  <Text span fw={600} c="dimmed" className={classes.countLabel}>
                    {label}
                  </Text>
                </span>
              </LinkAnchor>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
