'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, type ButtonProps } from '@mantine/core';
import { FiPlus } from 'react-icons/fi';
import { LinkButton } from '@/components/link/MantineLink';
import { useAuth } from '@/hooks/useAuth';
import { useLoginHref } from '@/hooks/useLoginHref';
import { getCollectionHref } from '@/lib/utils/link';
import { getRecordKey } from '@/lib/utils/atproto';
import CreateCollectionDrawer from '../createCollectionDrawer/CreateCollectionDrawer';
import { getCollectionPage } from '../../lib/dal';
import { PICKS_OF_2026_TAG } from '../../lib/picksOf2026';
import useMyPicksOf2026Collection from '../../lib/queries/useMyPicksOf2026Collection';

interface Props extends ButtonProps {
  label: string;
}

export default function PicksOf2026CreateButton(props: Props) {
  const { label, ...buttonProps } = props;
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const loginHref = useLoginHref();
  const router = useRouter();
  const { data: mine, isPending } = useMyPicksOf2026Collection();

  if (!isAuthenticated) {
    return (
      <LinkButton href={loginHref} color="violet" {...buttonProps}>
        Log in to {label.toLowerCase()}
      </LinkButton>
    );
  }

  if (mine?.uri) {
    return (
      <LinkButton
        href={getCollectionHref(mine.author.handle, getRecordKey(mine.uri))}
        color="violet"
        {...buttonProps}
      >
        View yours
      </LinkButton>
    );
  }

  return (
    <Fragment>
      <Button
        color="violet"
        leftSection={<FiPlus size={18} />}
        {...buttonProps}
        loading={isPending}
        onClick={() => setIsDrawerOpen(true)}
      >
        {label}
      </Button>

      <CreateCollectionDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        initialName="Picks of 2026"
        initialDescription={`#${PICKS_OF_2026_TAG}`}
        onCreatedId={async (id) => {
          const created = await getCollectionPage(id, { limit: 1 });
          if (created.uri) {
            router.push(
              getCollectionHref(
                created.author.handle,
                getRecordKey(created.uri),
              ),
            );
          }
        }}
      />
    </Fragment>
  );
}
