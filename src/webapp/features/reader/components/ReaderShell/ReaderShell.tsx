'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Drawer } from '@mantine/core';
import { useWindowEvent } from '@mantine/hooks';
import {
  ReaderLinkProvider,
  useReaderLinkReducer,
} from '../../lib/readerLinkState';
import type { ReaderLink } from '../../lib/useReaderLinks';
import ReaderToolbar from '../ReaderToolbar/ReaderToolbar';
import ReaderLinksDrawer from '../ReaderLinksDrawer/ReaderLinksDrawer';
import type { ReaderSettings } from '../ReaderTextSettings/ReaderTextSettings';
import { useSembleNavigation } from '@/features/semble/lib/sembleNavigation';

/** What the reader button hands whichever reader fits the URL */
export interface ReaderBodyProps {
  url: string;
  opened: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onSettingsChange: (settings: ReaderSettings) => void;
}

interface Props extends ReaderBodyProps {
  links: ReaderLink[];
  /** Undefined while loading */
  linkCount?: number;
  linksTitle?: string;
  emptyLinksLabel?: string;
  showLinksOption?: boolean;
  toolbarControls?: ReactNode;
  onShowLinkSource?: (postUri: string) => void;
  children: ReactNode;
}

const EscapeHoldContext = createContext<(delta: number) => void>(() => {});
const ToolbarInsetContext = createContext<(px: number) => void>(() => {});
const CloseReaderContext = createContext<() => void>(() => {});

/** Closes the reader, for links inside it that leave the page */
export const useCloseReader = () => useContext(CloseReaderContext);

/**
 * Keeps the toolbar centred over the reading column while a side panel
 * takes `px` from the reader's right edge
 */
export function useReaderToolbarInset(px: number) {
  const setInset = useContext(ToolbarInsetContext);
  useEffect(() => {
    setInset(px);
    return () => setInset(0);
  }, [px, setInset]);
}

/**
 * Keeps Escape from closing the reader while a layer inside it is open:
 * Mantine closes every open drawer from one window listener, so a nested
 * layer can't stop the key from reaching the reader on its own
 */
export function useHoldReaderEscape(held: boolean) {
  const adjust = useContext(EscapeHoldContext);
  useEffect(() => {
    if (!held) return;
    adjust(1);
    return () => adjust(-1);
  }, [held, adjust]);
}

/** Marks the reader's own layers, so Escape in any other one is left to it */
export const READER_LAYER_ATTRIBUTE = 'data-reader-layer';

/** Whether Escape belongs to a layer other than the reader's own */
export function isEscapeTaken(e: KeyboardEvent) {
  if (e.defaultPrevented) return true;
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return false;
  if (target.closest('input, textarea, select, [contenteditable="true"]'))
    return true;
  if (target.closest('[role="menu"], [role="listbox"]')) return true;
  // Any dialog but a reader drawer's own, such as a modal or a popover
  const dialog = target.closest('[role="dialog"]');
  const root = dialog?.closest(`[${READER_LAYER_ATTRIBUTE}]`);
  return !!dialog && root?.querySelector('[role="dialog"]') !== dialog;
}

/** The reader drawer, its toolbar and links drawer, around any content. */
export default function ReaderShell(props: Props) {
  const [linksOpen, setLinksOpen] = useState(false);
  const [escapeHolds, setEscapeHolds] = useState(0);
  const [toolbarInset, setToolbarInset] = useState(0);
  const adjustEscapeHolds = useCallback(
    (delta: number) => setEscapeHolds((n) => n + delta),
    [],
  );
  const [linkState, dispatchLink] = useReaderLinkReducer();
  // Hide while following a link so the page skeleton shows; the reader
  // remounts on the new page
  const isNavigating = useSembleNavigation()?.isNavigating;

  const close = () => {
    props.onClose();
    dispatchLink({ type: 'reset' });
  };

  // Popovers never hold focus, so Escape is handled here, first and only
  useWindowEvent(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && linkState.activeId !== null) {
        e.preventDefault();
        dispatchLink({ type: 'dismiss' });
      }
    },
    { capture: true },
  );

  const onShowLinkSource = props.onShowLinkSource;

  return (
    <ReaderLinkProvider state={linkState} dispatch={dispatchLink}>
      <Drawer
        opened={props.opened && !isNavigating}
        onClose={close}
        position="bottom"
        size="full"
        p={0}
        withCloseButton={false}
        {...{ [READER_LAYER_ATTRIBUTE]: true }}
        // Esc should close only what is stacked on top
        closeOnEscape={
          !linksOpen && linkState.activeId === null && escapeHolds === 0
        }
        styles={{
          content: {
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
          },
          body: {
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          },
        }}
      >
        <CloseReaderContext value={close}>
          <EscapeHoldContext value={adjustEscapeHolds}>
            <ToolbarInsetContext value={setToolbarInset}>
              {props.children}
            </ToolbarInsetContext>
          </EscapeHoldContext>
        </CloseReaderContext>

        <ReaderToolbar
          settings={props.settings}
          onSettingsChange={props.onSettingsChange}
          linkCount={props.linkCount}
          onOpenLinks={() => setLinksOpen(true)}
          onClose={close}
          extraControls={props.toolbarControls}
          insetRight={toolbarInset}
          showLinksOption={props.showLinksOption}
          emptyLinksLabel={props.emptyLinksLabel}
        />
      </Drawer>

      <ReaderLinksDrawer
        opened={linksOpen && !isNavigating}
        onClose={() => setLinksOpen(false)}
        links={props.links}
        articleUrl={props.url}
        title={props.linksTitle}
        onShowSource={
          onShowLinkSource &&
          ((postUri) => {
            setLinksOpen(false);
            onShowLinkSource(postUri);
          })
        }
      />
    </ReaderLinkProvider>
  );
}
