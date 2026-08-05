/**
 * World State — the single source of truth for The Last Website's
 * degradation, persistence, and narrative systems.
 *
 * Components render world state. They do not own narrative logic.
 */
import { create } from 'zustand';

// ─── Object state machine ─────────────────────────────────────────────────────

export type ObjectState =
  | 'stable'      // untouched, full integrity
  | 'tilted'      // first structural failure — damaged but still in place
  | 'detaching'   // transitional (brief, pre-fall)
  | 'fallen'      // detached, resting somewhere in the layout
  | 'dragging'    // user is moving it (transient — not persisted)
  | 'restored'    // returned to origin, slightly damaged
  | 'weakening'   // integrity declining, next fall imminent
  | 'lost';       // gone permanently

export type ExperiencePhase =
  | 'intact'      // site appears normal
  | 'degrading'   // visible collapse has begun
  | 'collapse'    // active structural failure
  | 'remnant';    // most of the site is gone

// ─── World object ─────────────────────────────────────────────────────────────

export interface WorldObject {
  id: string;
  state: ObjectState;
  /** 0–100. Full integrity at 100; 0 means gone. */
  integrity: number;
  /** Human-readable descriptor of the original DOM slot. */
  originKey: string;
  canRestore: boolean;
  /** How long a restoration lasts before decay resumes, in ms. */
  restorationDuration: number;
  /** Unix timestamp after which integrity begins decreasing again. null = no decay scheduled. */
  nextDecayAt: number | null;
  /** Fixed-coord resting position when fallen (null if in-heading). */
  position: { x: number; y: number } | null;
  /** Font metadata captured at detach time, so re-mounts render correctly. */
  fontMeta: { size: string } | null;
  /** ID of the story fragment unlocked when this object is interacted with. */
  storyClue?: string;
}

// ─── Slices that are written to sessionStorage ────────────────────────────────

type PersistedSlice = Pick<
  WorldState,
  'phase' | 'objects' | 'revealedFragments' | 'completedEvents' | 'sessionStartedAt'
>;

// ─── Full store shape ─────────────────────────────────────────────────────────

interface WorldState {
  phase: ExperiencePhase;
  objects: Record<string, WorldObject>;
  revealedFragments: string[];
  completedEvents: string[];
  sessionStartedAt: number;

  // Actions
  updateObject: (id: string, patch: Partial<Omit<WorldObject, 'id'>>) => void;
  revealFragment: (fragmentId: string) => void;
  completeEvent: (eventId: string) => void;
  setPhase: (phase: ExperiencePhase) => void;
}

// ─── Default object catalogue ─────────────────────────────────────────────────

const DEFAULT_OBJECTS: Record<string, WorldObject> = {
  'hero-c': {
    id: 'hero-c',
    state: 'stable',
    integrity: 100,
    originKey: 'home-hero-heading-c',
    canRestore: true,
    restorationDuration: 120_000, // 2 minutes
    nextDecayAt: null,
    position: null,
    fontMeta: null,
  },
};

// ─── SessionStorage persistence ───────────────────────────────────────────────

const SESSION_KEY = 'tlw-world-v1';

function loadSession(): Partial<PersistedSlice> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as Partial<PersistedSlice>;
  } catch {
    // Corrupt data — start fresh
  }
  return {};
}

function saveSession(state: PersistedSlice): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private mode — silently continue
  }
}

function pickPersisted(s: WorldState): PersistedSlice {
  return {
    phase: s.phase,
    objects: s.objects,
    revealedFragments: s.revealedFragments,
    completedEvents: s.completedEvents,
    sessionStartedAt: s.sessionStartedAt,
  };
}

// ─── Legacy migration ─────────────────────────────────────────────────────────
// Reads the old single-key sessionStorage written before this system existed.

function migrateLegacy(): Partial<PersistedSlice> {
  try {
    const legacyCTilted = sessionStorage.getItem('tlw-c-tilted');
    if (legacyCTilted === '1') {
      sessionStorage.removeItem('tlw-c-tilted');
      return {
        objects: {
          'hero-c': {
            ...DEFAULT_OBJECTS['hero-c'],
            state: 'tilted',
            integrity: 85,
          },
        },
        completedEvents: ['hero-c-tilt'],
      };
    }
  } catch {
    // Ignore
  }
  return {};
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useWorldStore = create<WorldState>((set, get) => {
  // Initialise from session, falling back to legacy migration, then defaults
  const legacy = migrateLegacy();
  const session = loadSession();

  // Session data wins over legacy migration; merge objects on top of defaults
  const mergedObjects: Record<string, WorldObject> = {
    ...DEFAULT_OBJECTS,
    ...(legacy.objects ?? {}),
    ...(session.objects ?? {}),
  };

  const initial: WorldState = {
    phase: session.phase ?? legacy.phase ?? 'intact',
    objects: mergedObjects,
    revealedFragments: session.revealedFragments ?? legacy.revealedFragments ?? [],
    completedEvents: session.completedEvents ?? legacy.completedEvents ?? [],
    sessionStartedAt: session.sessionStartedAt ?? Date.now(),

    updateObject(id, patch) {
      set(s => {
        if (!s.objects[id]) return s;
        const updated: WorldObject = { ...s.objects[id], ...patch };
        const objects = { ...s.objects, [id]: updated };
        const next = { ...s, objects };
        saveSession(pickPersisted(next));
        return { objects };
      });
    },

    revealFragment(fragmentId) {
      set(s => {
        if (s.revealedFragments.includes(fragmentId)) return s;
        const revealedFragments = [...s.revealedFragments, fragmentId];
        const next = { ...s, revealedFragments };
        saveSession(pickPersisted(next));
        return { revealedFragments };
      });
    },

    completeEvent(eventId) {
      set(s => {
        if (s.completedEvents.includes(eventId)) return s;
        const completedEvents = [...s.completedEvents, eventId];
        const next = { ...s, completedEvents };
        saveSession(pickPersisted(next));
        return { completedEvents };
      });
    },

    setPhase(phase) {
      set(s => {
        const next = { ...s, phase };
        saveSession(pickPersisted(next));
        return { phase };
      });
    },
  };

  return initial;
});

// Non-hook accessor — safe to call outside React components (e.g. useState initialisers)
export const getWorldState = () => useWorldStore.getState();
