/* Formatting helpers, plus the scheduling logic bound to the live plan for use in views. */
import { BASE, COURSES, DAYS, DAYS_LONG, SECTIONS, TERMS, type BaseCourse, type Term } from '../data/catalog';
import * as sched from '../logic/schedule';
import { S, type SavedOption } from '../state/store';

export const pad = (n: number): string => String(n).padStart(2, '0');
export const hm = (m: number): string => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const span = (a: number, b: number): string => `${hm(a)}–${hm(b)}`;
/** An icon from the inline SVG sprite in index.html. */
export const ic = (n: string, c = ''): string => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s: unknown): string => String(s).replace(/[&<>"]/g, c => ESC[c]);

export const codeOf = (k: string): string => SECTIONS[k].code;
export const sid = (k: string): string => SECTIONS[k].id;
export const fullName = (k: string): string => `${SECTIONS[k].code} Section ${SECTIONS[k].id}`;
export const planOf = (code: string): string | null => S.plan[code] || null;
export const inPlan = (k: string | null): boolean => !!k && S.plan[SECTIONS[k].code] === k;
export const firstSecFid = (): string => `sec-${S.active}-${COURSES[S.active].ids[0]}`;
export function secTimes(k: string): string {
  const s = SECTIONS[k];
  return `${s.m.map(x => DAYS[x[0]]).join(' / ')} · ${span(s.m[0][1], s.m[0][2])}`;
}
export const secDaysLong = (k: string): string => SECTIONS[k].m.map(x => DAYS_LONG[x[0]]).join(' and ');
export const optTitle = (o: SavedOption): string => (o.label?.trim() ? o.label.trim() : `Option ${o.n}`);
export const optName = (o: SavedOption): string => `${optTitle(o)} · ${fullName(o.sec)}`;
export function nowLabel(ts: number | null): string {
  if (!ts) return '';
  const d = new Date(ts);
  return `today at ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
/** Say something through the polite live region. */
export function announce(t: string): void {
  const el = document.getElementById('live');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => { el.textContent = t; }, 30);
}
export const reduced = (): boolean => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Current term metadata from setup. */
export const activeTerm = (): Term => TERMS.find(t => t.id === S.term) ?? TERMS[0];

/** Active base courses with their current locked flags applied from setup. */
export function activeBase(): BaseCourse[] {
  const on = new Set(S.baseIds);
  const lk = new Set(S.lockedIds);
  return BASE.filter(b => on.has(b.code)).map(b => ({ ...b, locked: lk.has(b.code) }));
}

// scheduling logic against the current plan, active base classes, and simulated seat releases
export const seatsOf = (k: string) => sched.seatsOf(k, S.released);
export const overlapsOf = (k: string) => sched.overlapsOf(S.plan, k, activeBase());
export const eligible = (k: string) => sched.eligible(S.plan, k, activeBase(), S.released);
export const weekWith = (x: string | null) => sched.weekWith(S.plan, x, activeBase());
export const halfState = (x: string | null) => sched.halfState(S.plan, x, activeBase());
export const diffHalf = (from: string | null, to: string | null) => sched.diffHalf(S.plan, from, to, activeBase());
export const takesOf = (k: string) => sched.takesOf(S.plan, k, activeBase());
export const freeList = (x: string | null) => sched.freeList(S.plan, x, activeBase());
export { clashName, halfName, listNames } from '../logic/schedule';
