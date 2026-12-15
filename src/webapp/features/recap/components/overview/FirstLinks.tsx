import { Image } from '@mantine/core';
import { MdLink } from 'react-icons/md';
import { getDisplayUrl, getDomain, getSembleHref } from '@/lib/utils/link';
import { formatCount } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import useLinkPreviews from '../../lib/useLinkPreviews';
import classes from './Overview.module.css';
import Rows from './Rows';

export default function FirstLinks(props: RecapPartProps) {
  const links = props.recap.firstLinks;
  const previews = useLinkPreviews(links);

  return (
    <div className={`${classes.tray} ${classes.narrow}`}>
      <Rows
        tiles
        lines={2}
        rows={links.map((link, index) => {
          const metadata = previews[index].data?.metadata;
          return {
            key: link.url,
            href: getSembleHref(link.url),
            title: metadata?.title || getDisplayUrl(link.url),
            meta: getDomain(link.url).replace(/^www\./, ''),
            trailing: (
              <span className={classes.cameLater}>
                <span className={classes.cameLaterValue}>
                  {formatCount(link.count)}
                </span>
                <span className={classes.cameLaterLabel}>came later</span>
              </span>
            ),
            media: metadata?.imageUrl ? (
              <Image src={metadata.imageUrl} alt="" className={classes.thumb} />
            ) : (
              <span className={classes.thumb} data-empty>
                <MdLink size={20} aria-hidden />
              </span>
            ),
          };
        })}
      />
    </div>
  );
}
