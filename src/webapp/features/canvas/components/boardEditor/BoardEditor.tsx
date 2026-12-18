'use client';

import 'tldraw/tldraw.css';
import {
  Button,
  Center,
  Stack,
  Text,
  useComputedColorScheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Editor,
  Tldraw,
  atom,
  type TLComponents,
  type TldrawOptions,
} from 'tldraw';
import { useAuth } from '@/hooks/useAuth';
import {
  attachCanvasController,
  type CanvasController,
  type CanvasLoadStatus,
} from '../../controller/canvasController';
import type { SeedProgress } from '../../controller/linkSeed';
import { getCollectionPageUrl, getDomain } from '@/lib/utils/link';
import { CanvasCollectionFramesProvider } from '../../lib/canvasCollectionFramesContext';
import { CanvasCopiesProvider } from '../../lib/canvasCopiesContext';
import { CanvasMediaRevealsProvider } from '../../lib/canvasMediaRevealsContext';
import { CanvasServerProvider } from '../../lib/canvasServerContext';
import { apiCanvasServer } from '../../server/apiCanvasServer';
import type { CanvasServer } from '../../server/canvasServer';
import { CollectionFrameShapeUtil } from '../../shapes/collectionFrame/CollectionFrameShapeUtil';
import { attachBoardExports } from '../../controller/boardExports';
import useCanvas from '../../lib/queries/useCanvas';
import { DEFAULT_CANVAS_NAME } from '../../storage/canvasStorage';
import { ConnectionArrowShapeUtil } from '../../shapes/connectionArrow/ConnectionArrowShapeUtil';
import { getShapeVisibility } from '../../shapes/shapeVisibility';
import { LinkCardShapeUtil } from '../../shapes/linkCard/LinkCardShapeUtil';
import { canvasStorage } from '../../storage/browserCanvasStorage';
import BoardContextMenu from '../boardContextMenu/BoardContextMenu';
import BoardHeader from '../boardHeader/BoardHeader';
import BoardNavigation, {
  ShowUiButton,
} from '../boardNavigation/BoardNavigation';
import SelectedArrowPill from '../arrowPill/SelectedArrowPill';
import BoardToolbar from '../boardToolbar/BoardToolbar';
import CardModals, { type CardModal } from '../cardModals/CardModals';
import QuickAdd from '../quickAdd/QuickAdd';
import ConnectionEditPopup from '../connectionEditPopup/ConnectionEditPopup';
import ConnectionPicker from '../connectionPicker/ConnectionPicker';
import DeleteConnectionModal from '../deleteConnectionModal/DeleteConnectionModal';
import ReadOnlyBanner from '../readOnlyBanner/ReadOnlyBanner';
import SelectionPopup from '../selectionPopup/SelectionPopup';
import UndoToast from '../undoToast/UndoToast';
import CanvasBoardSkeleton from '../canvasBoard/Skeleton.CanvasBoard';
import { canvasHref } from '../../lib/constants';
import { showCanvasError } from '../../lib/showCanvasError';
import { boardOverrides } from './boardOverrides';
import {
  createBoardExportProvider,
  type BoardExportContext,
} from './boardExportProvider';

// tldraw's licence forbids hiding, covering or restyling the "Made with
// tldraw" watermark, or interfering with licence key validation, which decides
// whether it shows. See TLDRAW-LICENSE.md.

// Replaces tldraw's arrow and frame
const shapeUtils = [
  LinkCardShapeUtil,
  ConnectionArrowShapeUtil,
  CollectionFrameShapeUtil,
];
const CARD_MODAL_MENU = 'canvas-card-modal';

function showSaveError(error: unknown) {
  console.warn(error);
  const quotaExceeded =
    error instanceof DOMException && error.name === 'QuotaExceededError';
  notifications.show({
    id: 'canvas-save-error',
    title: "Couldn't save this canvas",
    message: quotaExceeded
      ? 'Your browser storage is full. Free up space or recent changes will be lost.'
      : 'Recent changes may be lost. Reload the page to try again.',
    color: 'red',
    autoClose: false,
    withCloseButton: true,
    position: 'top-center',
  });
}

function showFilesRefused() {
  notifications.show({
    id: 'canvas-files-refused',
    title: "Images and files can't go on a canvas",
    message: 'A canvas holds links and notes. Paste or drop a link instead.',
    position: 'top-center',
  });
}

function showAlreadyInCollection(collectionName: string) {
  notifications.show({
    id: 'canvas-already-in-collection',
    title: `Already in ${collectionName}`,
    message: "A collection holds each person's card for a link once.",
    position: 'top-center',
  });
}

function showTakenOver() {
  notifications.show({
    id: 'canvas-taken-over',
    title: 'Canvas opened in another tab',
    message:
      "This tab is now read-only. Edits from the last moment before the switch weren't saved.",
    autoClose: false,
    withCloseButton: true,
    position: 'top-center',
  });
}

type Status = 'loading' | CanvasLoadStatus | 'failed';

interface Props {
  canvasId: string;
  seedUrl?: string;
  seedCollectionId?: string;
  // The API unless given
  server?: CanvasServer;
  onLoaded?(editor: Editor): void;
}

export default function BoardEditor(props: Props) {
  const server = props.server ?? apiCanvasServer;
  const onLoaded = props.onLoaded;
  const colorScheme = useComputedColorScheme();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  // Kept once known, so signing out doesn't detach the board and drop edits
  const [ownerDid, setOwnerDid] = useState<string>();
  if (user && !ownerDid) setOwnerDid(user.id);
  const [editor, setEditor] = useState<Editor | null>(null);
  const { data: canvas } = useCanvas(props.canvasId);
  const title = useRef(DEFAULT_CANVAS_NAME);
  useEffect(() => {
    title.current = canvas?.name ?? DEFAULT_CANVAS_NAME;
  }, [canvas?.name]);
  const onMount = useCallback((mounted: Editor) => {
    attachBoardExports(mounted, () => title.current);
    setEditor(mounted);
  }, []);
  const [status, setStatus] = useState<Status>('loading');
  const [controller, setController] = useState<CanvasController | null>(null);
  const [cardModal, setCardModal] = useState<CardModal | null>(null);
  const [seedProgress, setSeedProgress] = useState<SeedProgress | null>(null);
  // Read once: the seed leaves the address once used, and props that change
  // with it mustn't reattach the board
  const [seed] = useState(() => ({
    url: props.seedUrl,
    collectionId: props.seedCollectionId,
  }));
  // The header replaces the main and page menus: a board has one page
  const components = useMemo<TLComponents>(
    () => ({
      MenuPanel: () => (
        <BoardHeader
          canvasId={props.canvasId}
          refreshFailed={controller?.refreshFailed}
        />
      ),
      NavigationPanel: () => (
        <BoardNavigation
          arrowView={controller?.arrowView ?? null}
          noteView={controller?.noteView ?? null}
          quickAdd={controller?.quickAdd ?? null}
        />
      ),
      Toolbar: BoardToolbar,
      Overlays: SelectedArrowPill,
      ContextMenu: BoardContextMenu,
      TopPanel: () => (
        <ReadOnlyBanner onTakeOver={async () => controller?.takeOver()} />
      ),
    }),
    [props.canvasId, controller],
  );
  const overrides = useMemo(() => boardOverrides(controller), [controller]);
  const [exportContext] = useState(() =>
    atom<BoardExportContext>('board export', {
      queryClient,
      server,
      controller: null,
    }),
  );
  const options = useMemo<Partial<TldrawOptions>>(
    () => ({ exportProvider: createBoardExportProvider(exportContext) }),
    [exportContext],
  );

  useEffect(() => {
    exportContext.set({ queryClient, server, controller });
  }, [exportContext, queryClient, server, controller]);

  const isCardModalOpen = !!cardModal?.kind;

  // Open as a tldraw menu, so the board's shortcuts don't act on key presses
  // inside the modal
  useEffect(() => {
    if (!editor || !isCardModalOpen) return;
    editor.menus.addOpenMenu(CARD_MODAL_MENU);
    return () => editor.menus.deleteOpenMenu(CARD_MODAL_MENU);
  }, [editor, isCardModalOpen]);

  useEffect(() => {
    if (!editor || !ownerDid) return;
    let active = true;
    const attached = attachCanvasController({
      editor,
      server,
      queryClient,
      storage: canvasStorage,
      canvasId: props.canvasId,
      seedUrl: seed.url,
      seedCollectionId: seed.collectionId,
      ownerDid,
      collectionPageUrl: getCollectionPageUrl,
      onStorageError: showSaveError,
      onTakenOver: showTakenOver,
      onWritingAgain: () => notifications.hide('canvas-taken-over'),
      onNewerVersion: () => active && setStatus('newer-version'),
      onFilesRefused: showFilesRefused,
      onAlreadyInCollection: showAlreadyInCollection,
      onServerError: showCanvasError,
      onSeedProgress: (progress) => active && setSeedProgress(progress),
    });
    attached.loaded.then(
      (loaded) => {
        if (!active) return;
        setStatus(loaded);
        setController(attached);
        if (loaded === 'ready') onLoaded?.(editor);
        // Reloading would otherwise place a collection again after its
        // frame was deleted. Not a navigation, so the board stays attached.
        if ((seed.url || seed.collectionId) && !attached.seedNeedsRetry()) {
          window.history.replaceState(null, '', canvasHref(props.canvasId));
        }
      },
      (error) => {
        console.warn(error);
        if (active) setStatus('failed');
      },
    );
    return () => {
      active = false;
      setController(null);
      void attached.detach();
    };
  }, [editor, ownerDid, props.canvasId, seed, queryClient, server, onLoaded]);

  useEffect(() => {
    editor?.user.updateUserPreferences({ colorScheme });
  }, [editor, colorScheme]);

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <div style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}>
        <CanvasServerProvider server={server}>
          <CanvasCopiesProvider copies={controller?.copies ?? null}>
            <CanvasMediaRevealsProvider
              mediaReveals={controller?.mediaReveals ?? null}
            >
              <CanvasCollectionFramesProvider
                collectionFrames={controller?.collectionFrames ?? null}
              >
                <Tldraw
                  licenseKey={process.env.NEXT_PUBLIC_TLDRAW_LICENSE_KEY}
                  shapeUtils={shapeUtils}
                  getShapeVisibility={getShapeVisibility}
                  components={components}
                  overrides={overrides}
                  options={options}
                  onMount={onMount}
                >
                  <ShowUiButton />
                  {controller && (
                    <ConnectionPicker
                      picker={controller.connectionPicker}
                      titleOf={controller.titleOf}
                    />
                  )}
                  {controller && (
                    <ConnectionEditPopup edits={controller.connectionEdits} />
                  )}
                  {controller && (
                    <DeleteConnectionModal edits={controller.connectionEdits} />
                  )}
                  {controller && (
                    <SelectionPopup
                      popupCard={controller.popupCard}
                      linkSeed={controller.linkSeed}
                      onOpen={(kind, url) => setCardModal({ kind, url })}
                    />
                  )}
                </Tldraw>
              </CanvasCollectionFramesProvider>
            </CanvasMediaRevealsProvider>
            {controller && <QuickAdd quickAdd={controller.quickAdd} />}
            {controller && (
              <UndoToast
                undoToast={controller.undoToast}
                titleOf={controller.titleOf}
              />
            )}
            {controller && (
              <CardModals
                modal={cardModal}
                onClose={() =>
                  setCardModal((modal) => modal && { ...modal, kind: null })
                }
              />
            )}
          </CanvasCopiesProvider>
        </CanvasServerProvider>
      </div>
      {status === 'loading' && (
        <CanvasBoardSkeleton
          progress={seedProgress ? seedProgressText(seedProgress) : undefined}
        />
      )}
      {status !== 'ready' && status !== 'loading' && (
        <Center pos="absolute" inset={0} bg="var(--mantine-color-body)">
          <BoardStatus status={status} />
        </Center>
      )}
    </div>
  );
}

function seedProgressText(progress: SeedProgress) {
  switch (progress.step) {
    case 'link':
      return `Loading ${getDomain(progress.url)}…`;
    case 'ring':
      return `Loading ${progress.count} connected ${progress.count === 1 ? 'link' : 'links'}…`;
    case 'collection':
      return 'Loading collection…';
    case 'entries':
      return `Loading ${progress.count} ${progress.count === 1 ? 'card' : 'cards'}…`;
  }
}

interface BoardStatusProps {
  status: Exclude<Status, 'ready' | 'loading'>;
}

function BoardStatus(props: BoardStatusProps) {
  return (
    <Stack align="center" gap="sm">
      <Text fw={500}>
        {props.status === 'newer-version'
          ? 'This canvas was saved by a newer version of Semble.'
          : "Couldn't open this canvas."}
      </Text>
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </Stack>
  );
}
