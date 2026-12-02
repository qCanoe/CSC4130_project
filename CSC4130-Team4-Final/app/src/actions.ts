/* Every change to state goes through one of these named actions. */
import { BASE, COURSES, MAX_OPTIONS, SECTIONS, TERMS } from './data/catalog';
import { buildIcs } from './logic/schedule';
import { resetState, S, save, type State, type View } from './state/store';
import {
  activeBase, activeTerm, announce, clashName, codeOf, esc, firstSecFid, freeList, fullName, listNames, optName, optTitle, overlapsOf, planOf, seatsOf, secTimes, sid,
} from './ui/helpers';
import { render } from './ui/render';
import { hideToast, showToast } from './ui/toast';

/** Merge a change into state, save it, re-render, and optionally move focus to a data-fid. */
function set(p: Partial<State>, focus?: string | null): void {
  Object.assign(S, p);
  save();
  render(focus);
}

export function closeOverlays(): void {
  Object.assign(S, { drawer: false, swap: null, review: null, help: false, search: false, setup: false, summary: false, hover: null });
}

export const A = {
  preview(k: string) {
    if (S.preview === k) { A.closePreview(); return; }
    set({ preview: k, active: codeOf(k), course: null, view: 'workspace', drawer: false, hover: null });
    const ov = overlapsOf(k);
    const seats = seatsOf(k);
    announce(`Previewing ${fullName(k)}, ${secTimes(k)}. ${ov.length ? 'Overlaps ' + clashName(ov[0]) + '.' : seats === 0 ? 'Section is full.' : 'Not in your plan.'}`);
  },
  closePreview() {
    const was = S.preview;
    set({ preview: null }, was ? 'sec-' + was : null);
    announce('Preview closed. Your timetable is unchanged.');
  },
  saveOption(arg?: string) {
    const k = arg || S.preview; if (!k) return;
    const dup = S.options.find(o => o.sec === k);
    if (dup) { showToast(`${fullName(k)} is already saved as ${optTitle(dup)}.`); return; }
    if (S.options.length >= MAX_OPTIONS) {
      showToast(`You already have ${MAX_OPTIONS} options. Replace or delete one in Options.`, { label: 'Open Options', fn: () => A.tab('options') });
      return;
    }
    const n = S.optSeq + 1; const o = { id: 'o' + n, n, sec: k, at: Date.now() };
    set({ options: [...S.options, o], optSeq: n });
    showToast(`Saved as ${optName(o)}`, { label: 'View options', fn: () => A.tab('options') });
    announce(`Saved as ${optName(o)}. You are still in the workspace.`);
  },
  startRename(id?: string) {
    const o = S.options.find(x => x.id === id); if (!o) return;
    S._renaming = o.id;
    S._renameVal = o.label ?? '';
    render(`ren-in-${o.id}`);
  },
  saveRename(id?: string) {
    const targetId = id || S._renaming;
    const o = S.options.find(x => x.id === targetId);
    if (!o) { S._renaming = null; render(); return; }
    const next = (S._renameVal ?? '').trim().slice(0, 32);
    S._renaming = null;
    delete S._renameVal;
    const options = S.options.map(x => (x.id === o.id ? { ...x, label: next || undefined } : x));
    set({ options }, `ren-${o.id}`);
    showToast(next ? `Renamed to “${next}”.` : `Restored default name Option ${o.n}.`);
    announce(next ? `Option renamed to ${next}.` : `Option name reset to Option ${o.n}.`);
  },
  cancelRename() {
    const id = S._renaming;
    S._renaming = null;
    delete S._renameVal;
    render(id ? `ren-${id}` : null);
  },
  simulateRelease(k?: string) {
    const sec = k || S.preview; if (!sec || !SECTIONS[sec]) return;
    const prev = S.released[sec] ?? 0;
    set({ released: { ...S.released, [sec]: prev + 1 } });
    showToast(`Simulated 1 seat released in ${fullName(sec)}.`, {
      label: 'Undo',
      fn: () => {
        const next = { ...S.released };
        if (prev > 0) next[sec] = prev; else delete next[sec];
        set({ released: next });
        showToast('Simulated seat release undone.');
      },
    });
    announce(`Simulated 1 seat released in ${fullName(sec)}. It now has ${seatsOf(sec)} open seat.`);
  },
  use(k?: string, from?: string) {
    const sec = k || S.preview; if (!sec) return;
    closeOverlays();
    set({ review: { sec, back: from || null } }, 'rv-accept');
  },
  alts() { set({ drawer: true }, 'dr-close'); },
  closeDrawer() { set({ drawer: false, hover: null }, S.preview ? 'dp-alts' : firstSecFid()); },
  hover(k: string) { if (S.hover !== k) { S.hover = k; render(); } },
  unhover() { if (S.hover) { S.hover = null; render(); } },
  swap(to: string) { set({ drawer: false, hover: null, swap: { to } }, 'sw-use'); },
  swapBack() { set({ swap: null, drawer: true }, 'dr-close'); },
  closeSwap() { set({ swap: null }); },
  reviewBack() {
    if (!S.review) return;
    const { back, sec } = S.review; S.review = null;
    if (back === 'swap') set({ swap: { to: sec } }, 'sw-use');
    else if (back === 'compare') set({ view: 'compare' });
    else set({});
  },
  accept() {
    const r = S.review; if (!r) return;
    const code = codeOf(r.sec); const prev = planOf(code);
    S._justAccepted = code;
    setTimeout(() => { if (S._justAccepted === code) delete S._justAccepted; }, 800);
    set({
      history: [...S.history, { code, prev, at: Date.now() }], plan: { ...S.plan, [code]: r.sec }, active: code, review: null, swap: null,
      drawer: false, preview: null, view: 'workspace', updatedAt: Date.now(), chosen: null, sel: [],
    }, 'main');
    showToast(`Plan updated with ${fullName(r.sec)}`, { label: 'Undo', fn: A.undo }, true);
    announce(`Plan updated. ${fullName(r.sec)} is in your plan. Undo is available. Next, register in SIS.`);
  },
  undo() {
    const h = [...S.history]; const last = h.pop(); if (!last) return;
    const plan = { ...S.plan };
    if (last.prev) plan[last.code] = last.prev; else delete plan[last.code];
    set({ plan, history: h, active: last.code, updatedAt: Object.keys(plan).length ? Date.now() : null });
    hideToast();
    showToast('Change undone. Your previous plan is back.');
    announce('Change undone.');
  },
  restore() { A.undo(); },
  tab(v: string) { closeOverlays(); S._renaming = null; set({ view: v as View }, 'main'); },
  toggleSel(id: string) {
    let s = [...S.sel];
    if (s.includes(id)) s = s.filter(x => x !== id);
    else { if (s.length >= 2) s.shift(); s.push(id); }
    set({ sel: s });
  },
  compare() { if (S.sel.length !== 2) return; S._renaming = null; set({ view: 'compare', chosen: null }, 'main'); },
  choose(id: string) { set({ chosen: id }); },
  reviewChosen() { const o = S.options.find(o => o.id === S.chosen); if (o) A.use(o.sec, 'compare'); },
  openOption(id: string) {
    const o = S.options.find(o => o.id === id); if (!o) return;
    S._renaming = null;
    set({ view: 'workspace', preview: o.sec, active: codeOf(o.sec), course: null }, 'sec-' + o.sec);
    announce(`Showing ${optName(o)} on your timetable as a preview.`);
  },
  replaceOption(id: string) {
    const o = S.options.find(o => o.id === id); const pv = S.preview; if (!o || !pv) return;
    if (S.options.some(x => x.sec === pv && x.id !== id)) { showToast(`${fullName(pv)} is already saved.`); return; }
    const old = o.sec;
    set({ options: S.options.map(x => (x.id === id ? { ...x, sec: pv, at: Date.now() } : x)) });
    showToast(`${optTitle(o)} now holds ${fullName(pv)} (was ${fullName(old)}).`);
  },
  deleteOption(id: string) {
    const o = S.options.find(o => o.id === id); if (!o) return;
    const before = [...S.options];
    if (S._renaming === id) S._renaming = null;
    set({ options: S.options.filter(x => x.id !== id), sel: S.sel.filter(x => x !== id) });
    showToast(`Deleted ${optName(o)}`, { label: 'Undo', fn: () => { set({ options: before }); showToast('Option restored.'); } });
  },
  search() { S._q = ''; S._qi = 0; set({ search: true }, 'search-in'); },
  closeSearch() { set({ search: false }); },
  /** a course with sections becomes the active course; a fixed plan course opens its details */
  pickCourse(code: string) {
    closeOverlays();
    if (COURSES[code]) {
      const keep = !!S.preview && codeOf(S.preview) === code;
      set({ active: code, course: null, preview: keep ? S.preview : null, view: 'workspace' }, S._fromChip ? 'chip-' + code : `sec-${code}-${COURSES[code].ids[0]}`);
      announce(`${code} ${COURSES[code].title}: ${COURSES[code].ids.length} sections listed.`);
    } else set({ course: code, preview: null, view: 'workspace' });
  },
  /** course chips switch the list in one click */
  chip(code: string) { S._fromChip = true; A.pickCourse(code); S._fromChip = false; },
  help() { closeOverlays(); set({ help: true }, 'help-close'); },
  closeHelp() { set({ help: false }); },
  openSetup() { closeOverlays(); set({ setup: true }, 'setup-close'); },
  closeSetup() { set({ setup: false }); },
  setTerm(id?: string) {
    if (!id || !TERMS.some(t => t.id === id)) return;
    set({ term: id });
    announce(`Term set to ${activeTerm().label}.`);
  },
  toggleBase(code?: string) {
    if (!code || !BASE.some(b => b.code === code)) return;
    const has = S.baseIds.includes(code);
    const baseIds = has ? S.baseIds.filter(c => c !== code) : [...S.baseIds, code];
    const lockedIds = has ? S.lockedIds.filter(c => c !== code) : S.lockedIds;
    const course = S.course === code && has ? null : S.course;
    set({ baseIds, lockedIds, course });
  },
  toggleLock(code?: string) {
    if (!code || !S.baseIds.includes(code)) return;
    const has = S.lockedIds.includes(code);
    const lockedIds = has ? S.lockedIds.filter(c => c !== code) : [...S.lockedIds, code];
    set({ lockedIds });
  },
  openSummary() { closeOverlays(); set({ summary: true }, 'sum-close'); },
  closeSummary() { set({ summary: false }); },
  exportIcs() {
    const term = activeTerm();
    const ics = buildIcs(term.label, term.startMonday, activeBase(), S.plan);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planplayground-${term.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${term.label} timetable (.ics).`);
    announce('Timetable exported as an .ics calendar file.');
  },
  printSummary() {
    const term = activeTerm();
    const planned = Object.entries(S.plan);
    const base = activeBase();
    const pRows = planned.length
      ? planned.map(([code, k]) => `<tr><td><b>${esc(code)}</b> · ${esc(COURSES[code].title)}</td><td>Section ${esc(sid(k))}</td><td>${esc(secTimes(k))}</td><td>${seatsOf(k)} seats</td></tr>`).join('')
      : `<tr><td colspan="4">No sections added yet.</td></tr>`;
    const bRows = base.map(b => `<tr><td><b>${esc(b.code)}</b>${b.title ? ' · ' + esc(b.title) : ''}</td><td>${b.locked ? 'Locked' : 'Existing'}</td><td>${b.m.map(m => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][m[0]]).join(' / ')}</td><td>—</td></tr>`).join('');
    const html = `<!doctype html><meta charset=utf-8><title>PlanPlayground · Ready for SIS (${esc(term.label)})</title><body style="font:14px/1.5 system-ui;margin:32px;color:#101828"><h1 style="margin:0 0 4px">PlanPlayground · Ready for SIS</h1><p style="margin:0 0 18px;color:#556172">${esc(term.label)} · Registration window (sample): ${esc(term.window)} · Free half-days: ${esc(listNames(freeList(null)))}</p><h2 style="font-size:15px;margin:18px 0 8px">Sections to register in SIS</h2><table style="width:100%;border-collapse:collapse" border="1" cellpadding="8"><thead><tr><th align=left>Course</th><th align=left>Section</th><th align=left>Time</th><th align=left>Seats</th></tr></thead><tbody>${pRows}</tbody></table><h2 style="font-size:15px;margin:18px 0 8px">Your other classes</h2><table style="width:100%;border-collapse:collapse" border="1" cellpadding="8"><thead><tr><th align=left>Course</th><th align=left>Status</th><th align=left>Days</th><th align=left>Notes</th></tr></thead><tbody>${bRows}</tbody></table><p style="margin-top:20px;color:#556172;font-size:12px">Planning summary only — registration must be completed in SIS.</p><script>window.print()</script></body>`;
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank', 'noopener');
  },
  reset() { resetState(); hideToast(); render('main'); showToast('Sample data reset.'); },
  tipOk() { set({ tipSeen: true }); },
  degree() { set({ degreeOpen: !S.degreeOpen }); },
  /** opens a clearly labelled, simulated SIS page in a new tab; nothing is registered */
  sis() {
    const term = activeTerm();
    const planned = Object.entries(S.plan);
    const list = planned.length
      ? `<ul style="padding-left:20px">${planned.map(([code, k]) => `<li><b>${esc(code)} ${esc(COURSES[code].title)}, Section ${esc(sid(k))}</b> (${esc(secTimes(k))})</li>`).join('')}</ul>`
      : `<p>No planned sections yet. Return to PlanPlayground and accept a section first.</p>`;
    const html = `<!doctype html><meta charset=utf-8><title>Simulated SIS</title><body style="font:15px/1.5 system-ui;margin:0;background:#F4F6FA;color:#162338"><div style="max-width:640px;margin:64px auto;background:#fff;border:1px solid #DCE2EA;border-radius:10px;padding:32px"><p style="margin:0;color:#A62620;font-weight:600">Simulated SIS · part of the PlanPlayground prototype</p><h1 style="font-size:24px;margin:8px 0 16px">Course registration · ${esc(term.label)}</h1><p>In the real Student Information System you would now request seats for:</p>${list}<p>Registration window (sample): <b>${esc(term.window)}</b>.</p><p style="color:#485B70">No registration happens in this prototype. Close this tab to return to PlanPlayground.</p></div>`;
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank', 'noopener');
  },
};

export type ActionName = keyof typeof A;
