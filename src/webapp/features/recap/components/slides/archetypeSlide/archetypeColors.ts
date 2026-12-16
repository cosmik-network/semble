import type { Archetype } from '../../../lib/archetypes';

interface ArchetypeColor {
  /** A theme color. */
  color: string;
  /** Its hue, darker than the theme goes, for text on the light tint. */
  deep: string;
}

export const ARCHETYPE_COLORS: Record<Archetype, ArchetypeColor> = {
  CATALYST: { color: 'tangerine', deep: '#8f3300' },
  SCOUT: { color: 'yellow', deep: '#7a4a00' },
  CONNECTOR: { color: 'grape', deep: '#80008f' },
  COLLABORATOR: { color: 'teal', deep: '#05593f' },
  GARDENER: { color: 'lime', deep: '#3f6609' },
  ARCHIVIST: { color: 'blue', deep: '#00557a' },
};
