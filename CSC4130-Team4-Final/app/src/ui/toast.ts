/* One toast at a time. It times out (6 s, or 10 s for Undo) and pauses while hovered or focused. */
import { esc, ic, reduced } from './helpers';

export interface ToastAction { label: string; fn: () => void }
interface Toast { msg: string; action?: ToastAction; kind: 'ok' | 'warn' | 'neutral' }

let toast: Toast | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let toastStart = 0, toastLeft = 0;

export const currentToast = (): Toast | null => toast;

export function showToast(msg: string, action?: ToastAction, long = false): void {
  const kind = /already|Replace or delete/.test(msg) ? 'warn' : /^Deleted/.test(msg) ? 'neutral' : 'ok';
  hideToast();
  toast = { msg, action, kind };
  toastLeft = long ? 10000 : 6000;
  toastStart = Date.now();
  renderToast();
  runToast();
}

function bar(): HTMLElement | null { return document.querySelector<HTMLElement>('.toast .tbar i'); }

function runToast(): void {
  clearTimeout(toastTimer);
  toastStart = Date.now();
  toastTimer = setTimeout(fadeToast, toastLeft);
  const b = bar();
  if (b) {
    b.style.transition = 'none';
    b.style.transform = `scaleX(${toastLeft / 10000})`;
    requestAnimationFrame(() => { b.style.transition = `transform ${toastLeft}ms linear`; b.style.transform = 'scaleX(0)'; });
  }
}

function pauseToast(): void {
  if (!toast) return;
  clearTimeout(toastTimer);
  toastLeft = Math.max(1500, toastLeft - (Date.now() - toastStart));
  const b = bar();
  if (b && b.parentElement) {
    const r = b.getBoundingClientRect().width / b.parentElement.getBoundingClientRect().width;
    b.style.transition = 'none';
    b.style.transform = `scaleX(${r})`;
  }
}

export function fadeToast(): void {
  const el = document.querySelector('.toast');
  clearTimeout(toastTimer);
  if (!el) { hideToast(); return; }
  const cur = toast;
  el.classList.add('leaving'); // 160 ms slide-fade, or a 120 ms fade under reduced motion
  setTimeout(() => { if (toast === cur) hideToast(); }, reduced() ? 130 : 170);
}

export function hideToast(): void {
  clearTimeout(toastTimer);
  toast = null;
  renderToast();
}

function renderToast(): void {
  const r = document.getElementById('toast-root');
  if (!r) return;
  if (!toast) { r.innerHTML = ''; return; }
  const icon = { ok: 'check', warn: 'alert', neutral: 'info' }[toast.kind];
  const a = toast.action;
  r.innerHTML = `<div class="toast" role="status">
    <span class="t-ic ${toast.kind}">${ic(icon)}</span><span class="t-msg">${esc(toast.msg)}</span>
    ${a ? `<button class="btn ${a.label === 'Undo' ? 'btn-primary' : 'btn-secondary'} btn-xs" data-act="toastAct">${a.label === 'Undo' ? ic('undo', 'sm') : ''}${esc(a.label)}</button>` : ''}
    <button class="xbtn" data-act="toastClose" aria-label="Dismiss">${ic('x', 'sm')}</button>
    <div class="tbar" aria-hidden="true"><i></i></div></div>`;
  const el = r.firstElementChild as HTMLElement;
  el.addEventListener('mouseenter', pauseToast);
  el.addEventListener('mouseleave', runToast);
  el.addEventListener('focusin', pauseToast);
  el.addEventListener('focusout', runToast);
}
