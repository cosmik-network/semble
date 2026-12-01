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
import { notifications } from '@mantine/notifications';
import { useRef, useState } from 'react';
import useCreateConnection from '../../lib/mutations/useCreateConnection';
import {
  urlEndpoint,
  cardEndpoint,
  type ConnectionEndpoint,
} from '../../lib/connectionEndpoint';
import {} from 'react-icons/io';
import { LuChevronsUpDown, LuArrowUpDown } from 'react-icons/lu';
import { CONNECTION_TYPES } from '../../const/connectionTypes';
import type { AnnotationCard, ConnectionType } from '@semble/types';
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
import { annotationQuote } from '@/features/cards/lib/annotation';

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

/** How a link got into the form, for the `connection_created` event */
interface LinkPick {
  method: ConnectionLinkInputMethod;
  /** Whether the user already has it in their library, when the UI knows */
  inLibrary?: boolean;
}

interface Props {
  onClose: () => void;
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
  const hasAnnotationSource = !!props.sourceAnnotation;
  const createConnection = useCreateConnection();
  const addAnnotation = useAddAnnotation();
  const onboarding = useOnboardingMilestones();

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

  const sourceAnnotation: AnnotationDisplay | null =
    props.sourceAnnotation ?? pickedSourceAnnotation;
  const targetAnnotation: AnnotationDisplay | null = pickedTargetAnnotation;
  const hasAnnotationEnd = !!sourceAnnotation || !!targetAnnotation;

  // The viewer's own cards for these passages, when they have them — the CARD
  // endpoints of the connection to create
  const fixedSourceAnnotationStatus = useAnnotationStatus({
    url: props.sourceAnnotation?.url ?? '',
    exact: props.sourceAnnotation
      ? annotationQuote(props.sourceAnnotation)
      : '',
    enabled: hasAnnotationSource,
  });
  const pickedSourceAnnotationStatus = useAnnotationStatus({
    url: pickedSourceAnnotation?.url ?? '',
    exact: pickedSourceAnnotation
      ? annotationQuote(pickedSourceAnnotation)
      : '',
    enabled: !props.sourceAnnotation && !!pickedSourceAnnotation,
  });
  const targetAnnotationStatus = useAnnotationStatus({
    url: pickedTargetAnnotation?.url ?? '',
    exact: pickedTargetAnnotation
      ? annotationQuote(pickedTargetAnnotation)
      : '',
    enabled: !!pickedTargetAnnotation,
  });
  // Track the raw input values so we can auto-confirm valid URLs on submit
  const rawSourceInput = useRef(props.sourceUrl ?? '');
  const rawTargetInput = useRef(props.targetUrl ?? '');

  // Analytics only. Keyed by URL rather than by end, so a swap carries each
  // link's pick along with it.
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
  const initialAnnotationSourceInLibrary = props.sourceInLibrary;
  const linkPicks = useRef(initialLinkPicks());
  const swapClicks = useRef(0);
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
          return 'Source URL is required';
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

  const MAX_NOTE_LENGTH = 500;

  const handleSwapUrls = () => {
    swapClicks.current += 1;
    const currentSource = form.values.sourceUrl;
    const currentTarget = form.values.targetUrl;
    form.setFieldValue('sourceUrl', currentTarget);
    form.setFieldValue('targetUrl', currentSource);
  };

  /**
   * An annotation endpoint references the viewer's own card for the passage —
   * saving the passage first when they don't have one. Returns null (already
   * surfaced to the user) when the save fails.
   */
  const resolveAnnotationCardId = async (
    annotation: AnnotationDisplay,
    status: typeof fixedSourceAnnotationStatus,
    initialInLibrary?: boolean,
  ): Promise<string | null> => {
    const existing = status.data?.card?.id;
    if (existing) return existing;
    void initialInLibrary; // callers read it directly for analytics picks

    const notificationId = `save-annotation-${Date.now()}`;
    notifications.show({
      id: notificationId,
      loading: true,
      title: 'Saving annotation...',
      message: 'Please wait',
      position: 'top-center',
      autoClose: false,
      withCloseButton: false,
    });

    try {
      const result = await addAnnotation.mutateAsync({
        url: annotation.url,
        selectors: annotation.selectors,
      });
      // The connection create below shows its own toast; just clear the loader
      notifications.hide(notificationId);
      return result.annotationCardId;
    } catch {
      notifications.update({
        id: notificationId,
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

    // Same-page guard: a link cannot connect to itself, and an annotation
    // cannot connect to its own page. Two different passages on the same
    // page may be connected.
    const samePage =
      (sourceAnnotation?.url ?? values.sourceUrl) ===
      (targetAnnotation?.url ?? values.targetUrl);
    if (samePage) {
      const bothAnnotations = !!sourceAnnotation && !!targetAnnotation;
      const samePassage =
        bothAnnotations &&
        annotationQuote(sourceAnnotation!) ===
          annotationQuote(targetAnnotation!);
      if (!bothAnnotations || samePassage) {
        notifications.show({
          id: 'same-url-error',
          title: 'A link cannot be connected to itself',
          message: 'Please choose a different link to connect',
        });
        return;
      }
    }

    // ---- Resolve the source endpoint ----
    let source: ConnectionEndpoint;
    let sourcePick: LinkPick | undefined;

    if (sourceAnnotation) {
      const isFixed = !!props.sourceAnnotation;
      sourcePick = isFixed
        ? {
            method: 'fixed',
            inLibrary: fixedSourceAnnotationStatus.data
              ? !!fixedSourceAnnotationStatus.data.card
              : initialAnnotationSourceInLibrary,
          }
        : linkPicks.current.get(sourceAnnotation.url);

      // The viewer's own card for the passage — saved first if missing, so
      // the connection can reference their card
      const sourceCardId = await resolveAnnotationCardId(
        sourceAnnotation,
        isFixed ? fixedSourceAnnotationStatus : pickedSourceAnnotationStatus,
        initialAnnotationSourceInLibrary,
      );
      if (!sourceCardId) {
        return;
      }

      source = cardEndpoint(sourceCardId);
    } else {
      source = urlEndpoint(values.sourceUrl);
      sourcePick = linkPicks.current.get(values.sourceUrl);
    }

    // ---- Resolve the target endpoint ----
    let target: ConnectionEndpoint;

    if (targetAnnotation) {
      const targetCardId = await resolveAnnotationCardId(
        targetAnnotation,
        targetAnnotationStatus,
      );
      if (!targetCardId) {
        return;
      }

      target = cardEndpoint(targetCardId);
    } else {
      target = urlEndpoint(values.targetUrl);
    }

    const defaultConnectionType = props.defaultConnectionType ?? 'RELATED';
    const targetPick = targetAnnotation
      ? linkPicks.current.get(targetAnnotation.url)
      : linkPicks.current.get(values.targetUrl);

    createConnection.mutate(
      {
        source,
        target,
        connectionType: values.connectionType
          ? (values.connectionType as any)
          : undefined,
        note: values.note || undefined,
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
          swapped: swapClicks.current % 2 === 1,
          swap_clicks: swapClicks.current,
          has_note: !!values.note.trim(),
          source_input_method: sourcePick?.method,
          target_input_method: targetPick?.method,
          searched_links: searchedLinks.current,
          source_in_library: sourcePick?.inLibrary,
          target_in_library: targetPick?.inLibrary,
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
          searchedLinks.current = false;
        },
      },
    );
  };

  // ---- Source slot ----
  const sourceSlot = props.sourceAnnotation ? (
    <Stack gap={0}>
      <AnnotationSourcePreview annotation={props.sourceAnnotation} />
      <VisuallyHidden>
        <Input.Label htmlFor="sourceUrl">From</Input.Label>
      </VisuallyHidden>
    </Stack>
  ) : pickedSourceAnnotation ? (
    <Stack gap={0}>
      <AnnotationSourcePreview
        annotation={pickedSourceAnnotation}
        onRemove={() => setPickedSourceAnnotation(null)}
      />
      <VisuallyHidden>
        <Input.Label htmlFor="sourceUrl">From</Input.Label>
      </VisuallyHidden>
    </Stack>
  ) : hasFixedSource ? (
    <Stack gap={0}>
      <SourceCardPreview sourceUrl={form.values.sourceUrl} />
      <VisuallyHidden>
        <Input.Label htmlFor="sourceUrl">From</Input.Label>
      </VisuallyHidden>
    </Stack>
  ) : (
    <Stack gap={0}>
      <UrlSearchInput
        id="sourceUrl"
        label="From"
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
  const targetSlot = pickedTargetAnnotation ? (
    <Stack gap={0}>
      <AnnotationSourcePreview
        annotation={pickedTargetAnnotation}
        onRemove={() => setPickedTargetAnnotation(null)}
      />
      <VisuallyHidden>
        <Input.Label htmlFor="targetUrl">To</Input.Label>
      </VisuallyHidden>
    </Stack>
  ) : (
    <Stack gap={0}>
      <UrlSearchInput
        id="targetUrl"
        label="To"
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

        <Tooltip
          label={
            hasAnnotationEnd
              ? 'Swap the annotations in the connection form instead'
              : form.values.targetUrl
                ? 'Swap'
                : 'You need to add a link before swapping'
          }
          position="top"
        >
          <ActionIcon
            variant="light"
            size={'lg'}
            color={'blue'}
            radius={'xl'}
            onClick={handleSwapUrls}
            disabled={!form.values.targetUrl || hasAnnotationEnd}
            title={
              hasAnnotationEnd
                ? 'Swap the annotations in the connection form instead'
                : form.values.targetUrl
                  ? 'Swap'
                  : 'You need to add a link before swapping'
            }
          >
            <LuArrowUpDown size={16} />
          </ActionIcon>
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
          {sourceSlot}

          <ConnectionFlow>{connectionTypeSelector}</ConnectionFlow>

          {targetSlot}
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
          <Button
            type="submit"
            size="md"
            loading={createConnection.isPending || addAnnotation.isPending}
          >
            Create
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
