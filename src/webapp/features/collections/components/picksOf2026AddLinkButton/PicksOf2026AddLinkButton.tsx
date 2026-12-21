'use client';

import { Fragment, Suspense, useState } from 'react';
import { Button } from '@mantine/core';
import type { Collection } from '@semble/types';
import { FiPlus } from 'react-icons/fi';
import AddCardDrawer from '@/features/cards/components/addCardDrawer/AddCardDrawer';

interface Props {
  collection: Collection;
}

export default function PicksOf2026AddLinkButton(props: Props) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <Fragment>
      <Button
        color="violet"
        leftSection={<FiPlus size={18} />}
        onClick={() => setIsDrawerOpen(true)}
      >
        Add your first link
      </Button>

      {/* Its form suspends, which would blank the banners around it */}
      <Suspense>
        <AddCardDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          selectedCollection={props.collection}
        />
      </Suspense>
    </Fragment>
  );
}
