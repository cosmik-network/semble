import { Button, type ButtonProps } from '@mantine/core';
import { TbDownload } from 'react-icons/tb';
import { getRecapImageHref } from '../../lib/recapLinks';
import shellClasses from '../recapShell/RecapShell.module.css';

interface Props {
  handle: string;
  size?: ButtonProps['size'];
}

/** Saves the recap's share image. */
export default function RecapDownload(props: Props) {
  return (
    <Button
      component="a"
      href={getRecapImageHref(props.handle)}
      download={`semble-recap-2026-${props.handle}.png`}
      size={props.size}
      variant="default"
      leftSection={<TbDownload />}
      className={shellClasses.press}
    >
      Download image
    </Button>
  );
}
