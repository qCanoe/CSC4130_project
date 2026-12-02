/* Render the whole UI from state. Called after every action. */
import { COURSES } from '../data/catalog';
import { S } from '../state/store';
import { activeTerm, ic, inPlan, planOf, reduced } from './helpers';
import { morph } from './morph';
import { hideTip, tipTarget } from './tooltip';
import { viewCompare, viewOptions } from './views/options';
import { helpHTML, reviewHTML, searchHTML, setupHTML, summaryHTML, swapHTML } from './views/overlays';
import { viewWorkspace } from './views/workspace';

const $ = (id: string) => document.getElementById(id) as HTMLElement;

/** overlay trigger stack, so focus returns to the control that opened an overlay */
const stack: (string | null)[] = [];

/* ----- region transitions -----
   A change that swaps a whole region (screen, course list, decision panel, alternatives drawer) runs
   inside a View Transition: the browser cross-fades a snapshot of the old region into the live new one,
   so nothing blanks out between states. Only the regions named for that kind of change take part
   (see the html.vt-* rules in styles.css); everything else updates live with its own CSS transitions. */
type Kind = 'view' | 'course' | 'local';
const COURSE_ORDER = Object.keys(COURSES);
let last: { view: string; course: string; side: string } | null = null;
let running: ViewTransition | null = null;

/** What the decision column shows: changes here are what make the right-hand panel swap. */
function sideKey(): string {
  const pv = S.preview && !inPlan(S.preview) ? S.preview : '';
  return [S.drawer ? 'alts' : 'dp', S.course ?? '', pv, S.active, planOf(S.active) ?? ''].join('|');
}

function changeKind(): { kind: Kind | null; dir: string; side: string } {
  const now = { view: S.view === 'compare' ? 'compare' : S.view, course: S.active, side: sideKey() };
  const prev = last;
  last = now;
  const drawerMove = prev && prev.side.startsWith('alts') !== now.side.startsWith('alts')
    ? (now.side.startsWith('alts') ? 'open' : 'close') : 'swap';
  if (!prev) return { kind: null, dir: '', side: '' };
  if (prev.view !== now.view) return { kind: 'view', dir: '', side: '' };
  if (S.view !== 'workspace') return { kind: null, dir: '', side: '' };
  if (prev.course !== now.course) {
    return { kind: 'course', dir: COURSE_ORDER.indexOf(now.course) > COURSE_ORDER.indexOf(prev.course) ? 'next' : 'prev', side: drawerMove };
  }
  if (prev.side !== now.side) return { kind: 'local', dir: '', side: drawerMove };
  return { kind: null, dir: '', side: '' };
}

export function render(focusId?: string | null): void {
  const { kind, dir, side } = changeKind();
  const html = document.documentElement;
  if (!kind || !document.startViewTransition || document.hidden) { paint(focusId, kind); return; }
  // a new transition replaces one still running, so rapid clicks never queue up
  running?.skipTransition();
  html.classList.remove('vt-view', 'vt-course', 'vt-local');
  html.classList.add(`vt-${kind}`);
  if (kind === 'course') html.classList.add('vt-local');
  html.dataset.vtDir = dir;
  html.dataset.vtSide = side;
  const vt = document.startViewTransition(() => paint(focusId, kind));
  running = vt;
  vt.finished.finally(() => {
    if (running !== vt) return;
    running = null;
    html.classList.remove('vt-view', 'vt-course', 'vt-local');
  });
}

function paint(focusId: string | null | undefined, kind: Kind | null): void {
  const active = document.activeElement as HTMLElement | null;
  const prevF = active?.dataset ? active.dataset.fid ?? null : null;
  renderTop();
  renderMain();
  // returning to a screen re-mounts it: settle the blocks, strip cells and panels at once instead of
  // replaying every entrance (those animations are for changes, not for arriving at a screen)
  if (kind === 'view') settleEntrances($('main'));
  renderOverlay(prevF);
  const tf = tipTarget();
  if (tf && !document.contains(tf)) hideTip();
  const id = focusId || prevF;
  if (id) {
    const el = id === 'main' ? $('main') : document.querySelector<HTMLElement>(`[data-fid="${id}"]`);
    if (el) el.focus({ preventScroll: true });
  }
}

function settleEntrances(root: HTMLElement): void {
  if (!root.getAnimations) return;
  const view = root.querySelector('.view');
  for (const a of root.getAnimations({ subtree: true })) {
    const target = (a.effect as KeyframeEffect | null)?.target;
    if (a instanceof CSSAnimation && target !== view) a.finish();
  }
}

// the active-tab underline is rendered at its last position, then moved, so it slides instead of jumping
const IND = { x: 0, w: 0, live: false };
let lastCount: number | null = null;

export function placeInd(): void {
  const a = document.querySelector('.tab[aria-current="page"] .tl'), ind = document.querySelector<HTMLElement>('.tab-ind');
  if (!a || !ind || !ind.parentElement) return;
  const n = ind.parentElement.getBoundingClientRect(), r = a.getBoundingClientRect();
  IND.x = Math.round(r.left - n.left); IND.w = Math.round(r.width);
  ind.style.width = `${IND.w}px`; ind.style.transform = `translateX(${IND.x}px)`;
  if (!IND.live) requestAnimationFrame(() => requestAnimationFrame(() => { IND.live = true; ind.classList.add('live'); }));
}

export function resetInd(): void {
  document.querySelector('.tab-ind')?.classList.remove('live');
  IND.live = false;
  placeInd();
}

function renderTop(): void {
  const n = S.options.length, bump = lastCount !== null && n > lastCount; lastCount = n;
  const term = activeTerm();
  const planCount = Object.keys(S.plan).length;
  morph($('top'), `
  <div class="brand"><span class="mark" role="img" aria-label="PlanPlayground" data-tip="PlanPlayground"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#1447C8"/><g fill="#fff"><rect x="8" y="7" width="7" height="10" rx="2"/><rect x="8" y="19" width="7" height="6" rx="2"/><rect x="17" y="7" width="7" height="5" rx="2"/></g><rect x="17.75" y="14.75" width="5.5" height="9.5" rx="1.5" fill="none" stroke="#fff" stroke-width="1.5"/></svg></span><h1>Course planning</h1></div>
  <span class="pill">${ic('info', 'sm')}Planning tool · not registration</span>
  <nav class="tabs" aria-label="Main">
    <button class="tab" data-act="tab" data-arg="workspace" data-fid="tab-ws" ${S.view === 'workspace' ? 'aria-current="page"' : ''}><span class="tl">Course workspace</span></button>
    <button class="tab" data-act="tab" data-arg="options" data-fid="tab-opt" ${S.view !== 'workspace' ? 'aria-current="page"' : ''}><span class="tl">Options<span class="count${n ? ' has' : ''}${bump ? ' bump' : ''}" data-k="cnt-${n}" aria-label="${n} saved">${n}</span></span></button>
    <span class="tab-ind${IND.live ? ' live' : ''}" aria-hidden="true" style="width:${IND.w}px;transform:translateX(${IND.x}px)"></span>
  </nav>
  <span class="spacer"></span>
  <button class="btn btn-secondary btn-sm" data-act="openSummary" data-fid="sis-summary-btn" data-tip="View sections to register and export timetable">${ic('cal', 'sm')}Ready for SIS${planCount ? `<span class="count has" style="margin-left:2px">${planCount}</span>` : ''}</button>
  <button class="term-btn" data-act="openSetup" data-fid="setup-btn" data-tip="Change term or locked classes"><b>${term.label}</b><span>BS Computer Science</span><span class="badge b-muted">Sample data</span></button>
  <span class="sep" aria-hidden="true"></span>
  <button class="iconbtn ghost" data-act="help" data-fid="help-btn" aria-label="Help and glossary" data-tip="Help and glossary · ?">${ic('help', 'lg')}</button>`);
  placeInd();
}

function renderMain(): void {
  const html = S.view === 'options' ? viewOptions() : S.view === 'compare' ? viewCompare() : viewWorkspace();
  morph($('main'), `<div class="view" data-k="v-${S.view}">${html}</div>`);
  syncChips();
}

// course chips: the active one stays scrolled into view
let lastChip: string | null = null;
function syncChips(): void {
  const ch = document.querySelector<HTMLElement>('.chip[aria-pressed="true"]');
  if (!ch || ch.dataset.arg === lastChip || !ch.parentElement) return;
  lastChip = ch.dataset.arg ?? null;
  const rail = ch.parentElement;
  const left = ch.offsetLeft - rail.clientWidth / 2 + ch.offsetWidth / 2;
  rail.scrollTo?.({ left: Math.max(0, left), behavior: reduced() ? 'auto' : 'smooth' });
}

let leaveTimer: ReturnType<typeof setTimeout> | undefined;
export function renderOverlay(trigger?: string | null): void {
  const o = $('overlay');
  let h = '';
  if (S.swap) h = swapHTML();
  else if (S.review) h = reviewHTML();
  else if (S.search) h = searchHTML();
  else if (S.setup) h = setupHTML();
  else if (S.summary) h = summaryHTML();
  else if (S.help) h = helpHTML();
  const was = o.dataset.open === '1';
  o.dataset.open = h ? '1' : '';
  clearTimeout(leaveTimer);
  if (h) morph(o, h);
  else if (was) { // let the overlay fade out, then clear it
    [...o.children].forEach(c => c.classList.add('leaving'));
    leaveTimer = setTimeout(() => { if (o.dataset.open !== '1') o.innerHTML = ''; }, reduced() ? 130 : 190);
  }
  if (h && !was) stack.push(trigger || null);
  if (!h && was) {
    // return focus to the control that opened the overlay; if a re-render removed it
    // (e.g. the alternatives drawer closed behind a dialog), fall back to the nearest stable control
    const f = stack.pop();
    setTimeout(() => {
      // an action that already placed focus outside the closing overlay (e.g. accept → main) wins
      const a = document.activeElement;
      if (a && a !== document.body && !o.contains(a)) return;
      const el = [f, 'dp-alts', 'sb-close', 'main']
        .map(id => (id === 'main' ? $('main') : id ? document.querySelector<HTMLElement>(`[data-fid="${id}"]`) : null))
        .find((x): x is HTMLElement => !!x);
      el?.focus({ preventScroll: true });
    }, 0);
  }
  $('main').inert = !!h;
  $('top').inert = !!h;
}
