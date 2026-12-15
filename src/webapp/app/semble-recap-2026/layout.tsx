import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    template: '%s — Semble',
    default: '2026 recap — Semble',
  },
  description: 'A look back at a year of saving and connecting on Semble.',
};

interface Props {
  children: React.ReactNode;
}

export default function Layout(props: Props) {
  return props.children;
}
