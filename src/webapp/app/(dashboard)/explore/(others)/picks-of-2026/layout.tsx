import BackButton from '@/components/navigation/backButton/BackButton';
import Header from '@/components/navigation/header/Header';
import { getServerFeatureFlags } from '@/lib/serverFeatureFlags';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';

export const metadata: Metadata = {
  title: 'Picks of 2026',
  description:
    'The links that stuck with people this year, collected under #PicksOf2026',
};

interface Props {
  children: React.ReactNode;
}

export default async function Layout(props: Props) {
  if (!(await getServerFeatureFlags()).picksOf2026) notFound();

  return (
    <Fragment>
      <Header>
        <BackButton />
      </Header>
      {props.children}
    </Fragment>
  );
}
