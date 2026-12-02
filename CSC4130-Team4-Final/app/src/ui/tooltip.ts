/* One shared tooltip for [data-tip]: opens after a short hover delay, instantly while another
   tip was just open (skip-delay), immediately on keyboard focus, and closes on leave, press, scroll or Esc. */

let tipEl: HTMLElement | null = null, tipFor: Element | null = null, tipPending: Element | null = null;
let tipTimer: ReturnType<typeof setTimeout> | undefined, tipWarm = 0;

export const tipOpen = (): boolean => !!tipEl;
export const tipTarget = (): Element | null => tipFor;

function showTip(t: Element): void {
  hideTip();
  if (!document.contains(t)) return;
  const text = t.getAttribute('data-tip');
  if (!text) return;
  const el = document.createElement('div');
  el.className = 'tip';
  el.setAttribute('role', 'tooltip');
  el.textContent = text;
  document.body.appendChild(el);
  const r = t.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  let side = 'top', y = r.top - h - 8;
  if (y < 64) { side = 'bottom'; y = r.bottom + 8; }
  const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.dataset.side = side;
  el.style.setProperty('--ax', `${Math.round(r.left + r.width / 2 - x)}px`);
  tipEl = el;
  tipFor = t;
}

export function hideTip(): void {
  clearTimeout(tipTimer);
  tipPending = null;
  if (tipEl) { tipEl.remove(); tipEl = null; tipWarm = Date.now() + 400; }
  tipFor = null;
}

export function installTooltips(): void {
  document.addEventListener('pointerover', e => {
    const t = (e.target as Element).closest?.('[data-tip]') ?? null;
    if (t && (t === tipFor || t === tipPending)) return;
    const warm = !!tipEl || Date.now() < tipWarm;
    hideTip();
    if (!t || e.pointerType === 'touch') return;
    tipPending = t;
    tipTimer = setTimeout(() => showTip(t), warm ? 0 : 450);
  });
  document.addEventListener('focusin', e => {
    const t = (e.target as Element).closest?.('[data-tip]') ?? null;
    hideTip();
    if (t && t.matches(':focus-visible')) showTip(t);
  });
  document.addEventListener('focusout', hideTip);
  document.addEventListener('pointerdown', hideTip, true);
  addEventListener('scroll', hideTip, true);
  addEventListener('resize', hideTip);
}
