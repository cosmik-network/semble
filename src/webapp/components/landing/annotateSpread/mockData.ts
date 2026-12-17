/**
 * Static mock data for the decorative "Annotate" landing section. The passage is
 * verbatim from the essay, so don't reword it; the rest of the page is
 * drawn as placeholder bars rather than invented prose.
 */
import YouAvatar from '@/assets/avatars/you.svg';

export const annotatedPage = {
  domain: 'hapgood.us',
  title: 'The Garden and the Stream: A Technopastoral',
  faviconUrl: 'https://www.google.com/s2/favicons?domain=hapgood.us&sz=64',
  imageUrl:
    'https://hapgood.us/wp-content/uploads/2015/10/t_d4424f37-afe9-7065-bc7f-13540c92ce85.jpg',
  yourPassage:
    'In other words, the Stream replaces topology with serialization.',
};

export const yourAnnotation = {
  author: {
    name: 'You',
    initial: 'Y',
    color: '#D6009E',
    src: YouAvatar.src,
  },
  note: 'Feeds give us order, not structure. Connecting this to my Digital Gardens collection.',
  libraryCount: 4,
  connectionCount: 2,
};
