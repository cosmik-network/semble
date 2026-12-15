'use client';

import { ActionIcon, CopyButton, Menu, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useSearchParams } from 'next/navigation';
import { MdIosShare } from 'react-icons/md';
import { BiCopy } from 'react-icons/bi';
import { FaBluesky } from 'react-icons/fa6';
import { useQuery } from '@tanstack/react-query';
import { getAnnotationPageUrl, getSembleHref } from '@/lib/utils/link';
import { getAnnotation } from '@/features/cards/lib/dal';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { blueskyShareHref } from '@/features/reader/lib/blueskyShareHref';

interface Props {
  // On an annotation's page, which names it by cid rather than ?id=
  annotationCid?: string;
}

export default function ShareHeaderButton(props: Props) {
  const searchParams = useSearchParams();
  const annotation = useQuery({
    queryKey: cardKeys.annotation(props.annotationCid ?? ''),
    queryFn: () => getAnnotation(props.annotationCid!),
    enabled: !!props.annotationCid,
  });
  const rawId = props.annotationCid
    ? annotation.data?.annotation?.url
    : searchParams.get('id');

  if (!rawId) return null;

  const isAnnotation = !!props.annotationCid;
  const quote = annotation.data?.exact;

  const shareLink = props.annotationCid
    ? getAnnotationPageUrl(props.annotationCid)
    : `${process.env.NEXT_PUBLIC_APP_URL}${getSembleHref(rawId)}`;

  return (
    <Menu shadow="sm" position="bottom-end">
      <Menu.Target>
        <Tooltip label="Share" withArrow position="top">
          <ActionIcon variant="light" color="gray" size={36} radius={'xl'}>
            <MdIosShare />
          </ActionIcon>
        </Tooltip>
      </Menu.Target>
      <Menu.Dropdown>
        <CopyButton value={rawId}>
          {({ copy }) => (
            <Menu.Item
              leftSection={<BiCopy />}
              onClick={() => {
                copy();
                notifications.show({
                  message: isAnnotation
                    ? 'Source link copied!'
                    : 'Original link copied!',
                  position: 'top-center',
                });
              }}
            >
              {isAnnotation ? 'Copy source link' : 'Copy original link'}
            </Menu.Item>
          )}
        </CopyButton>
        <CopyButton value={shareLink}>
          {({ copy }) => (
            <Menu.Item
              leftSection={<MdIosShare />}
              onClick={() => {
                copy();
                notifications.show({
                  message: isAnnotation
                    ? 'Annotation link copied!'
                    : 'Semble page link copied!',
                  position: 'top-center',
                });
              }}
            >
              {isAnnotation ? 'Copy annotation link' : 'Copy Semble page link'}
            </Menu.Item>
          )}
        </CopyButton>
        {props.annotationCid && quote && (
          <Menu.Item
            component="a"
            href={blueskyShareHref(quote, props.annotationCid)}
            target="_blank"
            rel="noopener noreferrer"
            leftSection={<FaBluesky />}
          >
            Share via Bluesky
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
