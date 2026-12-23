'use client';

import {
  ActionIcon,
  Button,
  Card,
  Combobox,
  Group,
  Input,
  ScrollArea,
  Stack,
  Text,
  Textarea,
  Tooltip,
  useCombobox,
  VisuallyHidden,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { Fragment, useEffect, useRef, useState } from 'react';
import useCreateConnection from '../../lib/mutations/useCreateConnection';
import {
  urlEndpoint,
  cardEndpoint,
  type ConnectionEndpoint,
} from '../../lib/connectionEndpoint';
import {} from 'react-icons/io';
import { LuChevronsUpDown, LuArrowUpDown } from 'react-icons/lu';
import { CONNECTION_TYPES } from '../../const/connectionTypes';
import {
  computeAnnotationCID,
  type AnnotationCard,
  type ConnectionType,
  type GetAnnotationResponse,
} from '@semble/types';
import type { AnnotationDisplay } from '@/features/cards/lib/annotation';
import UrlSearchInput from './UrlSearchInput';
import SourceCardPreview from './SourceCardPreview';
import AnnotationSourcePreview from './AnnotationSourcePreview';
import { BsCheck, BsExclamation } from 'react-icons/bs';
import {
  CardSaveSource,
  ConnectionCreateSource,
} from '@/features/analytics/types';
import type {
  CardSaveAnalyticsContext,
  ConnectionLinkInputMethod,
} from '@/features/analytics/types';
import useOnboardingMilestones from '@/features/onboarding/lib/useOnboardingMilestones';
import NoteTextarea from '@/components/input/noteTextarea/NoteTextarea';
import ConnectionFlow from '../connectionFlow/ConnectionFlow';
import useAddAnnotation from '@/features/cards/lib/mutations/useAddAnnotation';
import { useAnnotationStatus } from '@/features/cards/lib/queries/useUrlStatus';
import useAnnotation from '@/features/cards/lib/queries/useAnnotation';
import { annotationQuote } from '@/features/cards/lib/annotation';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import {
  getAnnotation,
  getAnnotationFromMyLibrary,
} from '@/features/cards/lib/dal';
import { isAnnotationPage, parseAnnotationPage } from '@/lib/utils/link';

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

// Anything else can't be an annotation, and the API rejects it
const ANNOTATION_CID = /^[0-9a-z]{18,19}$/;

const annotationPageCid = (url: string): string | null => {
  const cid = url && isAnnotationPage(url) && parseAnnotationPage(url)?.cid;
  return cid && ANNOTATION_CID.test(cid) ? cid : null;
};

/**
 * The passage a page is for. The card it comes back on can quote several, so
 * only the page's own is kept.
 */
const pageAnnotation = (
  response: GetAnnotationResponse | undefined,
): AnnotationCard | null => {
  const annotation = response?.annotation;
  if (!annotation) return null;
  const { cid, exact } = response;
  const selector =
    annotation.selectors.find(
      (candidate) =>
        computeAnnotationCID(annotation.url, candidate.exact) === cid,
    ) ?? (exact ? { type: 'TextQuoteSelector' as const, exact } : null);
  return selector ? { ...annotation, cid, selectors: [selector] } : annotation;
};

/** How a link got into the form, for the `connection_created` event */
interface LinkPick {
  method: ConnectionLinkInputMethod;
  /** Whether the user already has it in their library, when the UI knows */
  inLibrary?: boolean;
}

interface Props {
  onClose: () => void;
  /** False while a modal animates out with the form still mounted */
  isOpen?: boolean;
  /** Where the form was opened from, for the `connection_created` event */
  createSource: ConnectionCreateSource;
  /** When provided the source is fixed (connecting from a card). When omitted both URLs are searchable. */
  sourceUrl?: string;
  /**
   * A fixed annotation source (connecting from an annotation card). Takes
   * precedence over sourceUrl; the target stays a searchable URL for now.
   */
  sourceAnnotation?: AnnotationDisplay;
  /** Whether the fixed source is in the user's library, when the opener knows */
  sourceInLibrary?: boolean;
  /** When provided the target is prefilled. */
  targetUrl?: string;
  /** Initial connection type; defaults to RELATED. */
  defaultConnectionType?: ConnectionType;
  analyticsContext?: CardSaveAnalyticsContext;
  /** Fires once the connection has been created */
  onCreated?: () => void;
}

export default function AddConnectionForm(props: Props) {
  const hasFixedSource = !!props.sourceUrl || !!props.sourceAnnotation;
  const createConnection = useCreateConnection();
  const addAnnotation = useAddAnnotation();
  const onboarding = useOnboardingMilestones();
  const queryClient = useQueryClient();
  const [isResolving, setIsResolving] = useState(false);
  // Closing the form calls off a submit that is still looking things up
  const isClosed = useRef(false);
  useEffect(() => {
    isClosed.current = props.isOpen === false;
    return () => {
      isClosed.current = true;
    };
  }, [props.isOpen]);

  // Annotations picked from search/recent cards in either slot. The fixed
  // source annotation (props.sourceAnnotation) takes precedence over a pick.
  const [pickedSourceAnnotation, setPickedSourceAnnotation] =
    useState<AnnotationCard | null>(null);
  const [pickedTargetAnnotation, setPickedTargetAnnotation] =
    useState<AnnotationCard | null>(null);

  // Mirrors for the validate closures, which must see the current picks
  const pickedSourceAnnotationRef = useRef<AnnotationCard | null>(null);
  pickedSourceAnnotationRef.current = pickedSourceAnnotation;
  const pickedTargetAnnotationRef = useRef<AnnotationCard | null>(null);
  pickedTargetAnnotationRef.current = pickedTargetAnnotation;

  // Track the raw input values so we can auto-confirm valid URLs on submit
  const rawSourceInput = useRef(props.sourceUrl ?? '');
  const rawTargetInput = useRef(props.targetUrl ?? '');

  // Analytics only
  const initialLinkPicks = () => {
    const picks = new Map<string, LinkPick>();
    if (props.sourceUrl) {
      picks.set(props.sourceUrl, {
        method: 'fixed',
        inLibrary: props.sourceInLibrary,
      });
    }
    if (props.targetUrl) picks.set(props.targetUrl, { method: 'prefilled' });
    return picks;
  };
  const linkPicks = useRef(initialLinkPicks());
  const swapClicks = useRef(0);
  // Slots keep their contents and trade places; the endpoints follow on submit
  const [swapped, setSwapped] = useState(false);
  const searchedLinks = useRef(false);

  const handleUrlSelect = (
    field: 'sourceUrl' | 'targetUrl',
    url: string,
    method?: ConnectionLinkInputMethod,
    inLibrary?: boolean,
  ) => {
    if (url && method) linkPicks.current.set(url, { method, inLibrary });
    // A URL pick replaces an annotation pick in the same slot
    if (field === 'sourceUrl') setPickedSourceAnnotation(null);
    else setPickedTargetAnnotation(null);
    form.setFieldValue(field, url);
  };

  const handleAnnotationSelect = (
    field: 'sourceUrl' | 'targetUrl',
    annotation: AnnotationCard,
    method?: ConnectionLinkInputMethod,
    inLibrary?: boolean,
  ) => {
    if (method) {
      linkPicks.current.set(annotation.url, { method, inLibrary });
    }
    // Or submit would take what was typed before the pick as the link
    if (field === 'sourceUrl') rawSourceInput.current = '';
    else rawTargetInput.current = '';
    form.setFieldValue(field, '');
    if (field === 'sourceUrl') setPickedSourceAnnotation(annotation);
    else setPickedTargetAnnotation(annotation);
  };

  const handleRawInput = (raw: typeof rawSourceInput, value: string) => {
    raw.current = value;
    // Pasting a link also runs a search; only words count as searching
    if (value.trim() && !isValidUrl(value.trim())) {
      searchedLinks.current = true;
    }
  };

  const typeCombobox = useCombobox({
    onDropdownClose: () => typeCombobox.resetSelectedOption(),
  });

  const form = useForm({
    initialValues: {
      sourceUrl: props.sourceUrl ?? '',
      targetUrl: props.targetUrl ?? '',
      connectionType: props.defaultConnectionType ?? 'RELATED',
      note: '',
    },
    validateInputOnChange: false,
    validateInputOnBlur: true,
    validate: {
      sourceUrl: (value) => {
        // An annotation source fills the slot; there is no URL to validate
        if (props.sourceAnnotation || pickedSourceAnnotationRef.current) {
          return null;
        }
        if (!value || value.trim() === '') {
          return 'Please enter a URL';
        }
        try {
          new URL(value);
          return null;
        } catch {
          return 'Please enter a valid URL';
        }
      },
      targetUrl: (value) => {
        // An annotation target fills the slot; there is no URL to validate
        if (pickedTargetAnnotationRef.current) return null;
        if (!value || value.trim() === '') {
          return 'Please enter a URL';
        }
        try {
          new URL(value);
          return null;
        } catch {
          return 'Please enter a valid URL';
        }
      },
    },
  });

  // A pasted link to an annotation's own page stands for the annotation
  const sourcePageCid = annotationPageCid(form.values.sourceUrl);
  const targetPageCid = annotationPageCid(form.values.targetUrl);
  const sourcePage = useAnnotation({
    cid: sourcePageCid ?? '',
    enabled: !!sourcePageCid,
  });
  const targetPage = useAnnotation({
    cid: targetPageCid ?? '',
    enabled: !!targetPageCid,
  });

  const sourceAnnotation: AnnotationDisplay | null =
    props.sourceAnnotation ??
    pickedSourceAnnotation ??
    (sourcePageCid ? pageAnnotation(sourcePage.data) : null);
  const targetAnnotation: AnnotationDisplay | null =
    pickedTargetAnnotation ??
    (targetPageCid ? pageAnnotation(targetPage.data) : null);

  // The viewer's own cards for these passages, when they have them — the CARD
  // endpoints of the connection to create
  const sourceAnnotationStatus = useAnnotationStatus({
    url: sourceAnnotation?.url ?? '',
    exact: sourceAnnotation ? annotationQuote(sourceAnnotation) : '',
    enabled: !!sourceAnnotation,
  });
  const targetAnnotationStatus = useAnnotationStatus({
    url: targetAnnotation?.url ?? '',
    exact: targetAnnotation ? annotationQuote(targetAnnotation) : '',
    enabled: !!targetAnnotation,
  });

  const MAX_NOTE_LENGTH = 500;

  const handleSwap = () => {
    swapClicks.current += 1;
    setSwapped((current) => !current);
  };

  const clearSource = () => {
    rawSourceInput.current = '';
    handleUrlSelect('sourceUrl', '');
  };

  const clearTarget = () => {
    rawTargetInput.current = '';
    handleUrlSelect('targetUrl', '');
  };

  // For a submit that beats the page query. Null when there is no such
  // annotation, which leaves a plain link; throws when the lookup fails.
  const fetchPageAnnotation = async (
    url: string,
  ): Promise<AnnotationDisplay | null> => {
    const cid = annotationPageCid(url);
    if (!cid) return null;
    const response = await queryClient.fetchQuery({
      queryKey: cardKeys.annotation(cid),
      queryFn: () => getAnnotation(cid),
    });
    return pageAnnotation(response);
  };

  /**
   * An annotation endpoint references the viewer's own card for the passage —
   * saving the passage first when they don't have one. Returns null when the
   * save fails (already surfaced to the user) or the form was closed.
   */
  const resolveAnnotationEndpoint = async (
    annotation: AnnotationDisplay,
  ): Promise<ConnectionEndpoint | null> => {
    const quote = annotationQuote(annotation);
    const notificationId = `save-annotation-${Date.now()}`;
    try {
      // Checked before saving, so a quick submit can't save it twice
      const status = await queryClient.fetchQuery({
        queryKey: cardKeys.annotationStatus(annotation.url, quote),
        queryFn: () => getAnnotationFromMyLibrary(annotation.url, quote),
        staleTime: Infinity,
      });
      if (status.card) return cardEndpoint(status.card.id);
      if (isClosed.current) return null;

      notifications.show({
        id: notificationId,
        loading: true,
        title: 'Saving annotation...',
        message: 'Please wait',
        position: 'top-center',
        autoClose: false,
        withCloseButton: false,
      });
      const result = await addAnnotation.mutateAsync({
        url: annotation.url,
        selectors: annotation.selectors,
      });
      // The connection create below shows its own toast; just clear the loader
      notifications.hide(notificationId);
      return cardEndpoint(result.annotationCardId);
    } catch {
      // The loader may not be up yet, and update alone would then show nothing
      notifications.hide(notificationId);
      notifications.show({
        color: 'red',
        title: 'Error',
        message: 'Could not save annotation',
        position: 'top-center',
        loading: false,
        autoClose: 5000,
        withCloseButton: true,
      });
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isResolving) return;
    setIsResolving(true);
    try {
      await submit();
    } finally {
      setIsResolving(false);
    }
  };

  const submit = async () => {
    // Auto-confirm valid URLs that were typed/pasted but not explicitly selected
    if (!form.values.sourceUrl && rawSourceInput.current) {
      try {
        new URL(rawSourceInput.current);
        handleUrlSelect('sourceUrl', rawSourceInput.current, 'pasted');
      } catch {
        // not a valid URL, let validation handle it
      }
    }
    if (!form.values.targetUrl && rawTargetInput.current) {
      try {
        new URL(rawTargetInput.current);
        handleUrlSelect('targetUrl', rawTargetInput.current, 'pasted');
      } catch {
        // not a valid URL, let validation handle it
      }
    }

    const validation = form.validate();
    if (validation.hasErrors) {
      return;
    }

    const values = form.getValues();
    let sourceEndAnnotation: AnnotationDisplay | null;
    let targetEndAnnotation: AnnotationDisplay | null;
    try {
      [sourceEndAnnotation, targetEndAnnotation] = await Promise.all([
        sourceAnnotation ?? fetchPageAnnotation(values.sourceUrl),
        targetAnnotation ?? fetchPageAnnotation(values.targetUrl),
      ]);
    } catch {
      if (isClosed.current) return;
      notifications.show({
        color: 'red',
        title: 'Error',
        message: 'Could not load annotation. Please try again.',
        position: 'top-center',
        autoClose: 5000,
        withCloseButton: true,
      });
      return;
    }
    if (isClosed.current) return;

    // Self-connection guard: a link cannot connect to itself, nor a passage
    // to itself. A passage may connect to its own page, as on the canvas, and
    // two different passages on the same page may be connected.
    const bothUrls = !sourceEndAnnotation && !targetEndAnnotation;
    const isSelf = bothUrls
      ? values.sourceUrl === values.targetUrl
      : sourceEndAnnotation?.cid === targetEndAnnotation?.cid;
    if (isSelf) {
      notifications.show({
        id: 'same-url-error',
        title: 'A link cannot be connected to itself',
        message: 'Please choose a different link to connect',
      });
      return;
    }

    const isFixedAnnotation = !!props.sourceAnnotation;
    const sourcePick: LinkPick | undefined = isFixedAnnotation
      ? {
          method: 'fixed',
          inLibrary: sourceAnnotationStatus.data
            ? !!sourceAnnotationStatus.data.card
            : props.sourceInLibrary,
        }
      : linkPicks.current.get(
          values.sourceUrl || sourceEndAnnotation?.url || '',
        );
    const targetPick = linkPicks.current.get(
      values.targetUrl || targetEndAnnotation?.url || '',
    );

    const sourceEnd = sourceEndAnnotation
      ? await resolveAnnotationEndpoint(sourceEndAnnotation)
      : urlEndpoint(values.sourceUrl);
    if (!sourceEnd) return;

    const targetEnd = targetEndAnnotation
      ? await resolveAnnotationEndpoint(targetEndAnnotation)
      : urlEndpoint(values.targetUrl);
    if (!targetEnd || isClosed.current) return;

    const [source, target] = swapped
      ? [targetEnd, sourceEnd]
      : [sourceEnd, targetEnd];
    const [fromPick, toPick] = swapped
      ? [targetPick, sourcePick]
      : [sourcePick, targetPick];
    const defaultConnectionType = props.defaultConnectionType ?? 'RELATED';

    createConnection.mutate(
      {
        source,
        target,
        connectionType: values.connectionType
          ? (values.connectionType as any)
          : undefined,
        note: values.note || undefined,
        annotationCids: [
          sourceEndAnnotation?.cid,
          targetEndAnnotation?.cid,
        ].filter((cid) => cid !== undefined),
        analytics: {
          create_source: props.createSource,
          card_context:
            props.createSource === ConnectionCreateSource.CARD
              ? props.analyticsContext?.saveSource
              : undefined,
          connection_type: values.connectionType,
          default_connection_type: defaultConnectionType,
          connection_type_changed:
            values.connectionType !== defaultConnectionType,
          swapped,
          swap_clicks: swapClicks.current,
          has_note: !!values.note.trim(),
          source_input_method: fromPick?.method,
          target_input_method: toPick?.method,
          searched_links: searchedLinks.current,
          source_in_library: fromPick?.inLibrary,
          target_in_library: toPick?.inLibrary,
          page_path:
            props.analyticsContext?.pagePath ?? window.location.pathname,
        },
      },
      {
        onSuccess: (data) => {
          // Gated on the id, not on reaching onSuccess: the connections DAL
          // swallows its errors and resolves undefined, so a failed create
          // lands here too and would otherwise be recorded as a real one.
          if (
            data?.connectionId &&
            props.analyticsContext?.saveSource === CardSaveSource.ONBOARDING
          ) {
            onboarding.recordConnectionCreated(data.connectionId);
          }
          if (data?.connectionId) props.onCreated?.();

          props.onClose();
          notifications.show({
            color: 'green',
            title: 'Success!',
            message: 'Connection created',
            position: 'top-center',
            loading: false,
            autoClose: 2000,
            icon: <BsCheck />,
          });
        },
        onError: () => {
          notifications.show({
            message: 'Could not create connection.',
            color: 'red',
            autoClose: 5000,
            withCloseButton: true,
            position: 'top-center',
            icon: <BsExclamation />,
          });
        },
        onSettled: () => {
          form.reset();
          setPickedSourceAnnotation(null);
          setPickedTargetAnnotation(null);
          linkPicks.current = initialLinkPicks();
          swapClicks.current = 0;
          setSwapped(false);
          searchedLinks.current = false;
        },
      },
    );
  };

  const sourceLabel = swapped ? 'To' : 'From';
  const targetLabel = swapped ? 'From' : 'To';
  const sourceFilled = !!sourceAnnotation || !!form.values.sourceUrl;
  const targetFilled = !!targetAnnotation || !!form.values.targetUrl;
  const canSwap = sourceFilled || targetFilled;
  const isSubmitting =
    isResolving || createConnection.isPending || addAnnotation.isPending;
  const swapLabel = canSwap
    ? 'Swap'
    : 'Add a link or annotation before swapping';

  // ---- Source slot ----
  const sourceSlot = sourceAnnotation ? (
    <Stack gap={0}>
      <AnnotationSourcePreview
        annotation={sourceAnnotation}
        onRemove={hasFixedSource ? undefined : clearSource}
      />
      <VisuallyHidden>
        <Input.Label htmlFor="sourceUrl">{sourceLabel}</Input.Label>
      </VisuallyHidden>
    </Stack>
  ) : hasFixedSource ? (
    <Stack gap={0}>
      <SourceCardPreview sourceUrl={form.values.sourceUrl} />
      <VisuallyHidden>
        <Input.Label htmlFor="sourceUrl">{sourceLabel}</Input.Label>
      </VisuallyHidden>
    </Stack>
  ) : (
    <Stack gap={0}>
      <UrlSearchInput
        id="sourceUrl"
        label={sourceLabel}
        placeholder="Search or paste a link"
        value={form.values.sourceUrl}
        error={form.errors.sourceUrl}
        onUrlSelect={(url, method, inLibrary) =>
          handleUrlSelect('sourceUrl', url, method, inLibrary)
        }
        onAnnotationSelect={(annotation, method, inLibrary) =>
          handleAnnotationSelect('sourceUrl', annotation, method, inLibrary)
        }
        allowAnnotations
        onInputChange={(value) => handleRawInput(rawSourceInput, value)}
      />
      {form.errors.sourceUrl && (
        <Text size="sm" c="red" mt="xs">
          {form.errors.sourceUrl}
        </Text>
      )}
    </Stack>
  );

  // ---- Target slot ----
  const targetSlot = targetAnnotation ? (
    <Stack gap={0}>
      <AnnotationSourcePreview
        annotation={targetAnnotation}
        onRemove={clearTarget}
      />
      <VisuallyHidden>
        <Input.Label htmlFor="targetUrl">{targetLabel}</Input.Label>
      </VisuallyHidden>
    </Stack>
  ) : (
    <Stack gap={0}>
      <UrlSearchInput
        id="targetUrl"
        label={targetLabel}
        placeholder="Search or paste a link"
        value={form.values.targetUrl}
        error={form.errors.targetUrl}
        onUrlSelect={(url, method, inLibrary) =>
          handleUrlSelect('targetUrl', url, method, inLibrary)
        }
        onAnnotationSelect={(annotation, method, inLibrary) =>
          handleAnnotationSelect('targetUrl', annotation, method, inLibrary)
        }
        allowAnnotations
        onInputChange={(value) => handleRawInput(rawTargetInput, value)}
      />
      {form.errors.targetUrl && (
        <Text size="sm" c="red" mt="xs">
          {form.errors.targetUrl}
        </Text>
      )}
    </Stack>
  );

  // ---- Connection type selector ----
  const connectionTypeSelector = (
    <Card
      radius="xl"
      bg="var(--mantine-color-default-hover)"
      p="xs"
      w="fit-content"
      mx="auto"
    >
      <Group gap={'xs'} align="center" justify="center">
        <Combobox
          shadow="sm"
          store={typeCombobox}
          position="bottom"
          width={320}
          onOptionSubmit={(value) => {
            form.setFieldValue('connectionType', value as ConnectionType);
            typeCombobox.closeDropdown();
          }}
        >
          <Combobox.Target>
            <Button
              color="green"
              size="sm"
              onClick={() => typeCombobox.toggleDropdown()}
              leftSection={
                form.values.connectionType
                  ? (() => {
                      const selectedType = CONNECTION_TYPES.find(
                        (t) => t.value === form.values.connectionType,
                      );
                      const Icon = selectedType?.icon;
                      return Icon ? <Icon size={16} /> : null;
                    })()
                  : null
              }
              rightSection={<LuChevronsUpDown />}
            >
              {form.values.connectionType
                ? CONNECTION_TYPES.find(
                    (t) => t.value === form.values.connectionType,
                  )?.label
                : 'Select a relation'}
            </Button>
          </Combobox.Target>
          <Combobox.Dropdown>
            <Combobox.Options>
              <ScrollArea.Autosize type="scroll" mah={300}>
                {CONNECTION_TYPES.map((type) => {
                  const Icon = type.icon;
                  const isSelected = form.values.connectionType === type.value;
                  return (
                    <Combobox.Option
                      key={type.value}
                      value={type.value}
                      p={5}
                      bg={
                        isSelected
                          ? 'var(--mantine-color-green-light)'
                          : undefined
                      }
                    >
                      <Group gap="sm" wrap="nowrap">
                        {Icon && <Icon size={20} color="green" />}
                        <Stack gap={0} style={{ flex: 1 }}>
                          <Text
                            size="sm"
                            c={'bright'}
                            fw={isSelected ? 600 : 500}
                          >
                            {type.label}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {type.description}
                          </Text>
                        </Stack>
                      </Group>
                    </Combobox.Option>
                  );
                })}
              </ScrollArea.Autosize>
            </Combobox.Options>
          </Combobox.Dropdown>
        </Combobox>

        <Tooltip label={swapLabel} position="top">
          {/* A disabled button gets no pointer events, so the tooltip hangs on this */}
          <span>
            <ActionIcon
              variant="light"
              size={'lg'}
              color={'blue'}
              radius={'xl'}
              onClick={handleSwap}
              disabled={!canSwap || isSubmitting}
              aria-label={swapLabel}
            >
              <LuArrowUpDown size={16} />
            </ActionIcon>
          </span>
        </Tooltip>
      </Group>
    </Card>
  );

  return (
    <form
      onSubmit={handleSubmit}
      style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
    >
      <Stack gap={'lg'} style={{ flex: 1 }}>
        {/* Source → Type selector → Target (single layout for both modes) */}
        <Stack gap={0}>
          {/* Keys keep each slot's input state across a swap */}
          <Fragment key={swapped ? 'target' : 'source'}>
            {swapped ? targetSlot : sourceSlot}
          </Fragment>

          <ConnectionFlow>{connectionTypeSelector}</ConnectionFlow>

          <Fragment key={swapped ? 'source' : 'target'}>
            {swapped ? sourceSlot : targetSlot}
          </Fragment>
        </Stack>

        <NoteTextarea
          label="Note"
          placeholder={
            CONNECTION_TYPES.find((t) => t.value === form.values.connectionType)
              ?.notePlaceholder ??
            'Explain the relationship between these resources...'
          }
          variant="filled"
          size="md"
          rows={3}
          maxLength={MAX_NOTE_LENGTH}
          aria-describedby="note-char-remaining"
          value={form.values.note}
          onValueChange={(v) => form.setFieldValue('note', v)}
          bottomSection={
            <Text inherit ml="auto" aria-hidden>
              {form.getValues().note.length} / {MAX_NOTE_LENGTH}
            </Text>
          }
        />
        <VisuallyHidden id="note-char-remaining" aria-live="polite">
          {`${MAX_NOTE_LENGTH - form.getValues().note.length} characters remaining`}
        </VisuallyHidden>

        <Group justify="space-between" gap={'xs'} grow mt="auto" mb="md">
          <Button
            variant="light"
            size="md"
            color={'gray'}
            onClick={props.onClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="md" loading={isSubmitting}>
            Create
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
