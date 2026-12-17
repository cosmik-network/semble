import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isRecapEnabled } from '@/features/recap/lib/recapPromo.server';

export const metadata: Metadata = {
  title: {
    template: '%s — Semble',
    default: '2026 Recap — Semble',
  },
  description: 'A look back at a year of saving and connecting on Semble.',
};

interface Props {
  children: React.ReactNode;
}

export default async function Layout(props: Props) {
  if (!(await isRecapEnabled())) notFound();
  return props.children;
}
