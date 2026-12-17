'use client';

import type { ButtonProps } from '@mantine/core';
import { track } from '@vercel/analytics';
import { LinkButton } from '@/components/link/MantineLink';
import type { RecapPromoPlacement } from '../../lib/recapPromo';

interface Props extends ButtonProps {
  href: string;
  placement: RecapPromoPlacement;
}

export default function RecapCtaButton(props: Props) {
  const { placement, ...buttonProps } = props;
  return (
    <LinkButton
      {...buttonProps}
      onClick={() => track('open recap', { from: placement })}
    />
  );
}
