/* App state: one object, changed only through actions, saved to localStorage. */
import { BASE, COURSES, FIRST_COURSE, SECTIONS, TERMS } from '../data/catalog';
import type { Plan } from '../logic/schedule';

export interface SavedOption { id: string; n: number; sec: string; at: number; label?: string }
export interface HistoryEntry { code: string; prev: string | null; at: number }
export type View = 'workspace' | 'options' | 'compare';

export interface State {
  plan: Plan;
  /** one entry per acceptance, so each can be undone */
  history: HistoryEntry[];
  preview: string | null;
  hover: string | null;
  options: SavedOption[];
  optSeq: number;
  view: View;
  /** option ids ticked for comparison (at most 2) */
  sel: string[];
  chosen: string | null;
  active: string;
  drawer: boolean;
  swap: { to: string } | null;
  review: { sec: string; back: string | null } | null;
  help: boolean;
  search: boolean;
  /** setup dialog (term, loaded base classes, locked flags) */
  setup: boolean;
  /** Ready for SIS summary dialog */
  summary: boolean;
  /** selected term id from TERMS */
  term: string;
  /** BASE course codes currently loaded into the student's starting week */
  baseIds: string[];
  /** BASE course codes marked as locked */
  lockedIds: string[];
  /** simulated seat releases keyed by section key (e.g. { 'CSC3150-E': 1 }) */
  released: Record<string, number>;
  /** a fixed plan course whose details are open */
  course: string | null;
  degreeOpen: boolean;
  tipSeen: boolean;
  updatedAt: number | null;
  // transient UI fields, never saved
  _q?: string;
  _qi?: number;
  _fromChip?: boolean;
  /** option id currently being renamed inline */
  _renaming?: string | null;
  /** draft label while renaming an option */
  _renameVal?: string;
  /** course code just accepted, so its plan blocks can time their fill after the dialog leaves */
  _justAccepted?: string;
}

export const STORAGE_KEY = 'planplayground-v4-courses';

const DEFAULT_BASE_IDS = BASE.map(b => b.code);
const DEFAULT_LOCKED_IDS = BASE.filter(b => b.locked).map(b => b.code);

export const DEFAULT: Readonly<State> = {
  plan: {}, history: [], preview: null, hover: null, options: [], optSeq: 0, view: 'workspace', sel: [], chosen: null,
  active: FIRST_COURSE, drawer: false, swap: null, review: null, help: false, search: false, setup: false, summary: false,
  term: TERMS[0].id, baseIds: [...DEFAULT_BASE_IDS], lockedIds: [...DEFAULT_LOCKED_IDS], released: {},
  course: null, degreeOpen: false, tipSeen: false, updatedAt: null,
};

const CLOSED = { drawer: false, swap: null, review: null, help: false, search: false, setup: false, summary: false, hover: null } as const;

/** Read saved state, dropping anything that no longer matches the catalogue. */
export function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (v && typeof v === 'object') {
      const st: State = { ...structuredClone(DEFAULT), ...(v as Partial<State>), ...CLOSED };
      st.plan = Object.fromEntries(
        Object.entries(st.plan && typeof st.plan === 'object' ? st.plan : {}).filter(([c, k]) => SECTIONS[k] && SECTIONS[k].code === c),
      );
      st.options = (st.options || []).filter(o => SECTIONS[o.sec]);
      st.history = (st.history || []).filter(h => COURSES[h.code]);
      if (!COURSES[st.active]) st.active = FIRST_COURSE;
      if (st.preview && !SECTIONS[st.preview]) st.preview = null;
      if (!TERMS.some(t => t.id === st.term)) st.term = TERMS[0].id;
      const validBase = new Set(DEFAULT_BASE_IDS);
      st.baseIds = Array.isArray(st.baseIds) ? st.baseIds.filter(c => validBase.has(c)) : [...DEFAULT_BASE_IDS];
      st.lockedIds = Array.isArray(st.lockedIds) ? st.lockedIds.filter(c => validBase.has(c)) : [...DEFAULT_LOCKED_IDS];
      st.released = st.released && typeof st.released === 'object'
        ? Object.fromEntries(Object.entries(st.released).filter(([k, n]) => SECTIONS[k] && typeof n === 'number' && n > 0))
        : {};
      return st;
    }
  } catch { /* corrupt or unavailable storage: start fresh */ }
  return structuredClone(DEFAULT);
}

/** The single live state object. It is mutated in place so every module sees the same one. */
export const S: State = load();

export function save(): void {
  try {
    const { plan, history, options, optSeq, tipSeen, updatedAt, active, term, baseIds, lockedIds, released } = S;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ plan, history, options, optSeq, tipSeen, updatedAt, active, term, baseIds, lockedIds, released }));
  } catch { /* storage full or blocked: the session still works */ }
}

/** Clear saved data and put the state back to the sample defaults. */
export function resetState(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  Object.assign(S, structuredClone(DEFAULT));
  delete S._q; delete S._qi; delete S._fromChip; delete S._renaming; delete S._renameVal;
}
