'use client';

import { ActionIcon, Menu, Tooltip } from '@mantine/core';
import Link from 'next/link';
import { TfiBlackboard } from 'react-icons/tfi';
import { FiPlus } from 'react-icons/fi';
import {
  CanvasSeed,
  RECENT_CANVASES_LIMIT,
  canvasHref,
  seededCanvasHref,
} from '../../lib/constants';
import useCanvases from '../../lib/queries/useCanvases';

interface Props {
  seed: CanvasSeed;
}

// Starts a new board from the seed, or adds it to a recent one
export default function OpenInCanvasMenu(props: Props) {
  return (
    <Menu position="bottom-end" shadow="sm" withinPortal>
      <Menu.Target>
        <Tooltip label="Open in canvas" withArrow position="top">
          <ActionIcon
            variant="light"
            color="gray"
            size={36}
            radius="xl"
            aria-label="Open in canvas"
          >
            <TfiBlackboard />
          </ActionIcon>
        </Tooltip>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          component={Link}
          href={seededCanvasHref(props.seed)}
          prefetch={false}
          leftSection={<FiPlus />}
        >
          New canvas
        </Menu.Item>
        <RecentCanvases seed={props.seed} />
      </Menu.Dropdown>
    </Menu>
  );
}

// Mounted only while the menu is open, so the boards aren't read or polled
// on every page that shows the button
function RecentCanvases(props: Props) {
  const { data: canvases } = useCanvases();
  const recent = (canvases ?? []).slice(0, RECENT_CANVASES_LIMIT);
  if (recent.length === 0) return null;

  return (
    <>
      <Menu.Divider />
      <Menu.Label>Add to a canvas</Menu.Label>
      {recent.map((canvas) => (
        <Menu.Item
          key={canvas.id}
          component={Link}
          href={canvasHref(canvas.id, props.seed)}
          prefetch={false}
        >
          {canvas.name}
        </Menu.Item>
      ))}
    </>
  );
}
