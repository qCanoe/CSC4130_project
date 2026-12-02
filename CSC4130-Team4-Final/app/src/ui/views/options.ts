/* Options page (saved weeks) and the side-by-side Compare view. */
import { COURSES, DAYS, MAX_OPTIONS, T } from '../../data/catalog';
import { S, type SavedOption } from '../../state/store';
import {
  codeOf, diffHalf, eligible, esc, freeList, hm, ic, inPlan, listNames, optName, optTitle, overlapsOf, pad, seatsOf, secTimes, sid, takesOf, weekWith,
} from '../helpers';

/** A small week: the week with section `sec` (or the current plan when null), with `sec` highlighted. */
export function miniWeek(sec: string | null): string {
  const hrs: string[] = []; for (let i = 0; i <= 10; i += 2) hrs.push(`<span style="top:${i * 28}px">${pad(8 + i)}</span>`);
  const w = weekWith(sec); const ovs = sec && !inPlan(sec) ? overlapsOf(sec) : [];
  const cols = DAYS.map((_d, day) => {
    const bl: string[] = []; const top = (a: number) => ((a - T(8, 0)) / 60) * 28; const h = (a: number, b: number) => ((b - a) / 60) * 28 - 2;
    w.forEach(e => {
      const m = e.m; if (m[0] !== day) return; const st = `top:${top(m[1]) + 1}px;height:${h(m[1], m[2])}px;`;
      if (e.c.cand) {
        const isOv = ovs.some(o => o.meet === m);
        bl.push(`<div class="mb ${isOv ? 'ov' : 'hi'}" style="${st}${isOv ? 'left:calc(50% + 1px)' : ''}">${isOv ? ic('alert', 'sm') + ' ' + e.c.sec : e.c.code.slice(3) + ' · ' + e.c.sec + '<br>' + hm(m[1])}</div>`);
        return;
      }
      const isOv = ovs.some(o => o.with === m); const cls = e.c.locked ? 'locked' : e.c.inplan ? 'plan' : 'planned';
      bl.push(`<div class="mb ${cls}" style="${st}${isOv ? 'right:calc(50% + 1px)' : ''}">${isOv ? (e.c.locked ? ic('lock', 'sm') : e.c.code.slice(3)) : e.c.code + (e.c.locked ? '<br>Locked' : e.c.inplan ? ' ' + e.c.sec : '')}</div>`);
    });
    return `<div class="mc">${bl.join('')}</div>`;
  }).join('');
  return `<div class="mini" aria-hidden="true"><div></div>${DAYS.map(d => `<div class="dh">${d}</div>`).join('')}<div class="hrs">${hrs.join('')}</div>${cols}</div>`;
}

export function viewOptions(): string {
  if (!S.options.length) return `<div class="empty">${ic('bookmark', 'lg')}<h2>No saved options yet</h2><p>Preview a section in Course workspace and choose <b>Save as option</b> to keep that week for comparison. Saving never changes your plan.</p><button class="btn btn-primary" data-act="tab" data-arg="workspace" data-fid="empty-go">Go to Course workspace</button></div>`;
  const pv = S.preview;
  const pvOk = !!pv && !inPlan(pv) && eligible(pv);
  const cards = S.options.map(o => {
    const sel = S.sel.includes(o.id); const seats = seatsOf(o.sec); const ip = inPlan(o.sec); const renaming = S._renaming === o.id;
    const heading = renaming
      ? `<div class="ren-row"><input class="ren-in" data-input="rename" data-fid="ren-in-${o.id}" value="${esc(S._renameVal ?? '')}" placeholder="Option ${o.n}" maxlength="32" aria-label="Name for Option ${o.n}"><button class="btn btn-primary btn-xs" data-act="saveRename" data-arg="${o.id}" data-fid="ren-ok-${o.id}">Save</button><button class="btn btn-text btn-xs" data-act="cancelRename" data-fid="ren-no-${o.id}">Cancel</button></div>`
      : `<h3>${esc(optName(o))}</h3>`;
    return `<article class="opt ${sel ? 'sel' : ''}" aria-label="${esc(optName(o))}">
      <div class="top-r"><div class="opt-hd">${heading}<div class="sub">${secTimes(o.sec)}${ip ? `<span class="badge b-plan">${ic('check', 'sm')}In my plan</span>` : ''}</div></div>
        <label class="chk"><input type="checkbox" data-change="toggleSel" data-arg="${o.id}" data-fid="chk-${o.id}" ${sel ? 'checked' : ''}>Compare</label></div>
      ${miniWeek(o.sec)}
      <div class="change"><div class="r"><b>Free</b><span>${listNames(freeList(o.sec))}</span></div><div class="r"><b>Seats</b><span>${seats <= 3 ? '<span class="t-warn">Only ' + seats + ' left</span>' : seats + ' open'}</span></div></div>
      <div class="acts"><button class="btn btn-text btn-sm" data-act="openOption" data-arg="${o.id}" data-fid="op-${o.id}">${ic('eye', 'sm')}Open on timetable</button>
        ${renaming ? '' : `<button class="btn btn-text btn-sm" data-act="startRename" data-arg="${o.id}" data-fid="ren-${o.id}">${ic('edit', 'sm')}Rename</button>`}
        ${pvOk && pv !== o.sec ? `<button class="btn btn-text btn-sm" data-act="replaceOption" data-arg="${o.id}" data-fid="rp-${o.id}">${ic('replace', 'sm')}Replace with ${codeOf(pv!)} ${sid(pv!)}</button>` : ''}
        <span style="flex:1"></span><button class="btn btn-danger-text btn-sm" data-act="deleteOption" data-arg="${o.id}" data-fid="del-${o.id}" aria-label="Delete ${esc(optName(o))}">${ic('trash', 'sm')}Delete</button></div>
    </article>`;
  }).join('');
  const n = S.sel.length;
  const free = MAX_OPTIONS - S.options.length;
  // one slot spanning the free columns, not a row of identical empty cards
  const slots = free ? `<div class="opt slot" style="grid-column:span ${free}">${ic('bookmark')}<h3>${free === 1 ? '1 slot free' : free + ' slots free'}</h3><p class="sub">Preview another section and choose Save as option.</p><button class="btn btn-secondary btn-sm" data-act="tab" data-arg="workspace" data-fid="add-opt">Go to Course workspace</button></div>` : '';
  return `<div class="opt-grid">${cards}${slots}</div>
    <div class="cmpbar"><span>${n === 2 ? 'Two options ticked.' : n === 1 ? 'Tick one more option to compare.' : 'Tick two options to compare their weeks.'}</span><span class="grow"></span>
    <button class="btn btn-primary" data-act="compare" data-fid="cmp-go" ${n === 2 ? '' : 'disabled aria-disabled="true"'}>${ic('cols', 'sm')}Compare 2 options</button></div>`;
}

/** "Frees Tue morning; takes Fri morning", sentence-cased whichever part comes first. */
function versus(opens: number[], closes: number[]): string {
  const parts = [opens.length ? 'frees ' + listNames(opens) : '', closes.length ? 'takes ' + listNames(closes) : ''].filter(Boolean);
  const s = parts.join('; ') || 'same free half-days';
  return s[0].toUpperCase() + s.slice(1);
}

export function viewCompare(): string {
  const os = S.sel.map(id => S.options.find(o => o.id === id)).filter((o): o is SavedOption => !!o);
  if (os.length !== 2) { S.view = 'options'; return viewOptions(); }
  const [x, y] = os; const same = codeOf(x.sec) === codeOf(y.sec);
  const col = (o: SavedOption, other: SavedOption) => {
    const df = diffHalf(other.sec, o.sec); const seats = seatsOf(o.sec); const ch = S.chosen === o.id; const tk = takesOf(o.sec);
    return `<section class="col-c ${ch ? 'chosen' : ''}" aria-labelledby="h-${o.id}">
      <div style="display:flex;align-items:flex-start;gap:12px"><div><h2 id="h-${o.id}">${esc(optName(o))}</h2><div class="sub" style="color:var(--ink-2)">${secTimes(o.sec)}</div></div><span style="flex:1"></span>
      <button class="btn btn-secondary choose" aria-pressed="${ch}" data-act="choose" data-arg="${o.id}" data-fid="ch-${o.id}">${ch ? ic('check', 'sm') + 'Chosen' : 'Choose this option'}</button></div>
      ${miniWeek(o.sec)}
      <dl class="gl"><dt class="g">Keeps free</dt><dd>${listNames(freeList(o.sec))}</dd>
      <dt class="l">Takes</dt><dd>${tk.length ? listNames(tk) : 'No free half-day'}</dd>
      <dt>Versus ${esc(optTitle(other))}</dt><dd>${versus(df.opens, df.closes)}</dd>
      <dt>Seats</dt><dd>${seats <= 3 ? '<span class="t-warn">Only ' + seats + ' left</span>' : seats + ' open'}</dd></dl></section>`;
  };
  const chosen = S.options.find(o => o.id === S.chosen); const cx = COURSES[codeOf(x.sec)];
  return `<div class="crumbs"><button class="btn btn-text btn-sm" data-act="tab" data-arg="options" data-fid="cmp-back">${ic('back', 'sm')}Options</button><span class="sl" aria-hidden="true">/</span><h2>Compare options</h2><span class="meta">${same ? cx.code + ' · ' + cx.title : 'Sections of ' + codeOf(x.sec) + ' and ' + codeOf(y.sec)}</span></div>
    <div class="cmp">${col(x, y)}${col(y, x)}</div>
    <div class="legend" style="margin:12px 0 0;justify-content:flex-start"><span><i class="sw sw-planned"></i>Same in both</span><span><i class="sw sw-locked"></i>Locked</span><span><i class="sw sw-plan"></i>In my plan</span><span><i class="sw" style="background:var(--primary)"></i>Option section (differs)</span></div>
    <div class="cmpbar"><span class="grow"></span>
      <span class="muted">${chosen ? '' : 'Nothing is chosen yet.'}</span>
      <button class="btn btn-primary" data-act="reviewChosen" data-fid="cmp-review" ${chosen ? '' : 'disabled aria-disabled="true"'}>${chosen ? 'Review ' + esc(optTitle(chosen)) : 'Choose an option'}</button></div>`;
}
