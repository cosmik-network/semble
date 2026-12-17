'use client';

import { Anchor } from '@mantine/core';
import type { ReactNode } from 'react';

/**
 * An in-page link that glides to its target instead of jumping. The target's
 * `scroll-margin-top` still applies.
 */
export default function SectionLink(props: {
  targetId: string;
  children: ReactNode;
}) {
  return (
    <Anchor
      component="a"
      href={`#${props.targetId}`}
      c="blue"
      inherit
      onClick={(e) => {
        const target = document.getElementById(props.targetId);
        if (!target) return;
        e.preventDefault();
        const reduceMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches;
        target.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        window.history.pushState(null, '', `#${props.targetId}`);
      }}
    >
      {props.children}
    </Anchor>
  );
}
