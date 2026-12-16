'use client';

import { useId, useState } from 'react';
import { Text } from '@mantine/core';
import type { Crowd } from './heap';
import classes from './Network.module.css';

export interface Face {
  name: string;
  href?: string;
  avatar?: string;
  /** e.g. "15,316 cards, 16% of all" */
  detail: string;
}

/** The top curators as faces at the heart of a crowd of everyone else */
export default function CuratorHeaps(props: {
  faces: Face[];
  crowd: Crowd;
  topValue: number;
  restValue: number;
  topShare: string;
  topLabel: string;
  restShare: string;
  restLabel: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const shown = props.faces[active ?? 0];

  return (
    <div className={classes.heaps}>
      <Text
        fz="sm"
        fw={500}
        c="dimmed"
        aria-live="polite"
        className={classes.heapReadout}
      >
        <Text component="span" fz="sm" fw={700} c="bright">
          {shown.name}
        </Text>{' '}
        {shown.detail}
      </Text>

      <svg
        viewBox={`0 0 ${props.crowd.width} ${props.crowd.height}`}
        className={classes.heapSvg}
        data-dimmed={active !== null || undefined}
      >
        <defs>
          {props.crowd.faces.map((p, index) => (
            <clipPath key={index} id={`${id}-${index}`}>
              <circle cx={p.x} cy={p.y} r={p.r} />
            </clipPath>
          ))}
        </defs>
        <g aria-hidden>
          {props.crowd.grains.map((p, index) => (
            <circle
              key={index}
              cx={p.x}
              cy={p.y}
              r={p.r}
              className={classes.heapGrain}
            />
          ))}
        </g>
        {props.crowd.faces.map((p, index) => {
          const face = props.faces[index];
          return (
            <a
              key={index}
              href={face.href}
              aria-label={`${face.name}, ${face.detail}`}
              className={classes.heapFace}
              data-active={index === active || undefined}
              onPointerEnter={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={p.r}
                className={classes.heapFaceBack}
              />
              {face.avatar && (
                <image
                  href={face.avatar}
                  x={p.x - p.r}
                  y={p.y - p.r}
                  width={p.r * 2}
                  height={p.r * 2}
                  clipPath={`url(#${id}-${index})`}
                  preserveAspectRatio="xMidYMid slice"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={p.r}
                className={classes.heapFaceRing}
              />
            </a>
          );
        })}
      </svg>

      {/* The two shares as one whole, so they read as a split, not two facts */}
      <div className={classes.shareLine}>
        <div className={classes.shareTrack} aria-hidden>
          <span style={{ flexGrow: props.topValue }} />
          <span style={{ flexGrow: props.restValue }} data-rest />
        </div>
        <div className={classes.shareLabels}>
          <div>
            <span className={classes.heapShare}>{props.topShare}</span>
            <Text fz="sm" fw={500} c="dimmed">
              {props.topLabel}
            </Text>
          </div>
          {props.restValue > 0 && (
            <div className={classes.shareRest}>
              <span className={`${classes.heapShare} ${classes.heapShareRest}`}>
                {props.restShare}
              </span>
              <Text fz="sm" fw={500} c="dimmed">
                {props.restLabel}
              </Text>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
