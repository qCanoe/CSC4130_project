/* Event delegation: controls declare data-act / data-change / data-input / data-hover, handled here. */
import { A } from './actions';
import { S } from './state/store';
import { reduced } from './ui/helpers';
import { renderOverlay } from './ui/render';
import { currentToast, fadeToast, hideToast } from './ui/toast';
import { hideTip, tipOpen } from './ui/tooltip';
import { cmdItems } from './ui/views/overlays';

type Handler = (arg?: string, arg2?: string) => void;
const actions = A as unknown as Record<string, Handler | undefined>;
const closestEl = (t: EventTarget | null, sel: string): HTMLElement | null =>
  t instanceof Element ? (t.closest(sel) as HTMLElement | null) : null;

export function installEvents(): void {
  document.addEventListener('click', e => {
    const t = closestEl(e.target, '[data-act]');
    if (!t && S.drawer && !closestEl(e.target, '.drawer-in') && !closestEl(e.target, '#overlay') && !closestEl(e.target, '#toast-root')) {
      A.closeDrawer();
      return;
    }
    if (!t || (t as HTMLButtonElement).disabled || t.getAttribute('aria-disabled') === 'true') return;
    const { act, arg, arg2 } = t.dataset;
    if (act === 'toastAct') { const a = currentToast()?.action; hideToast(); a?.fn(); return; }
    if (act === 'toastClose') { fadeToast(); return; }
    if (act) actions[act]?.(arg, arg2);
  });

  document.addEventListener('change', e => {
    const t = closestEl(e.target, '[data-change]');
    if (t?.dataset.change) actions[t.dataset.change]?.(t.dataset.arg);
  });

  document.addEventListener('input', e => {
    const t = closestEl(e.target, '[data-input]') as HTMLInputElement | null;
    if (!t) return;
    if (t.dataset.input === 'rename') { S._renameVal = t.value; return; }
    S._q = t.value; S._qi = 0;
    renderOverlay();
  });

  // alternatives drawer: hovering or focusing a card ghosts that section on the timetable
  let hoverEl: HTMLElement | null = null;
  document.addEventListener('mouseover', e => {
    const alt = closestEl(e.target, '[data-hover]');
    if (alt === hoverEl) return;
    if (hoverEl) A.unhover();
    hoverEl = alt;
    if (alt?.dataset.hover) A.hover(alt.dataset.hover);
  });
  document.addEventListener('focusin', e => {
    const alt = closestEl(e.target, '[data-hover]');
    if (alt?.dataset.hover) A.hover(alt.dataset.hover);
  });

  // command palette: pointer moves the highlighted row, like cmdk
  document.addEventListener('pointermove', e => {
    const it = closestEl(e.target, '.cmd-item');
    if (!it || +(it.dataset.idx ?? 0) === (S._qi || 0)) return;
    S._qi = +(it.dataset.idx ?? 0);
    renderOverlay();
  });

  document.addEventListener('keydown', e => {
    const open = document.getElementById('overlay')?.dataset.open === '1';
    const target = e.target as HTMLElement;
    const typing = /input|textarea/i.test(target.tagName);
    if (closestEl(target, '[data-input="rename"]')) {
      if (e.key === 'Enter') { A.saveRename(); e.preventDefault(); return; }
      if (e.key === 'Escape') { A.cancelRename(); e.preventDefault(); return; }
    }
    if (e.key === 'Escape') {
      if (tipOpen()) hideTip();
      if (S.review) { A.reviewBack(); e.preventDefault(); return; }
      if (S.swap) { A.swapBack(); e.preventDefault(); return; }
      if (S.drawer) { A.closeDrawer(); return; }
      if (S.search) { A.closeSearch(); return; }
      if (S.setup) { A.closeSetup(); return; }
      if (S.summary) { A.closeSummary(); return; }
      if (S.help) { A.closeHelp(); return; }
      if (S.preview && S.view === 'workspace') { A.closePreview(); return; }
    }
    // arrow keys walk the section list and the alternatives without tabbing through every badge
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
      const g = closestEl(target, '.sections,.drawer-in');
      if (g) {
        const l = [...g.querySelectorAll<HTMLElement>(g.matches('.sections') ? '.sec' : '.alt .go')];
        const i = l.indexOf(target);
        const n = i < 0 ? null : l[i + (e.key === 'ArrowDown' ? 1 : -1)];
        if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); e.preventDefault(); return; }
      }
    }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !open && closestEl(target, '.crs')) {
      const l = [...document.querySelectorAll<HTMLElement>('.crs .chip')];
      const n = l[l.indexOf(target) + (e.key === 'ArrowRight' ? 1 : -1)];
      if (n && n.parentElement) {
        n.focus();
        const r = n.parentElement;
        r.scrollTo({ left: Math.max(0, n.offsetLeft - r.clientWidth / 2 + n.offsetWidth / 2), behavior: reduced() ? 'auto' : 'smooth' });
        e.preventDefault();
        return;
      }
    }
    if (e.key === '?' && !open && !typing) { A.help(); e.preventDefault(); return; }
    if (closestEl(target, '[data-input="q"]')) {
      const n = cmdItems().length;
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) {
        S._qi = ((S._qi || 0) + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
        renderOverlay();
        document.querySelector('.cmd-item[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
        e.preventDefault();
        return;
      }
      if (e.key === 'Enter') { document.querySelector<HTMLElement>('.cmd-item[aria-selected="true"]')?.click(); e.preventDefault(); return; }
    }
    if (e.key === '/' && !open && !typing && S.view === 'workspace') { A.search(); e.preventDefault(); return; }
    // keep Tab inside an open dialog
    if (e.key === 'Tab' && open) {
      const box = document.querySelector('#overlay [role="dialog"]');
      if (!box) return;
      const f = [...box.querySelectorAll<HTMLElement>('button:not([disabled]),input,[href],[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    }
  });
}
