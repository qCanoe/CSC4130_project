/* Course workspace: course list (left), weekly timetable (centre), decision panel or alternatives drawer (right). */
import { COURSES, DAYS, DAYS_LONG, SECTIONS, T, type Meeting } from '../../data/catalog';
import { S } from '../../state/store';
import {
  activeBase, activeTerm, clashName, codeOf, diffHalf, eligible, esc, freeList, fullName, halfName, halfState, ic, inPlan, listNames, nowLabel,
  optTitle, overlapsOf, pad, planOf, seatsOf, secDaysLong, secTimes, sid, span, weekWith,
} from '../helpers';

export function viewWorkspace(): string {
  return `<div class="ws">${leftCol()}${centreCol()}${S.drawer ? drawerHTML() : rightCol()}</div>`;
}

/* ----- left: course chips and sections ----- */
function leftCol(): string {
  const c = COURSES[S.active]; const pk = planOf(c.code);
  const items = c.ids.map(id => {
    const k = `${c.code}-${id}`;
    const s = SECTIONS[k]; const seats = seatsOf(k); const ov = overlapsOf(k); const full = seats === 0; const ip = pk === k; const opt = S.options.find(o => o.sec === k);
    const badges: string[] = [];
    if (ip) badges.push(`<span class="badge b-plan">${ic('check', 'sm')}In my plan</span>`);
    if (ov.length && !ip) badges.push(`<span class="badge b-danger">${ic('alert', 'sm')}Overlaps ${ov[0].course.code} · ${DAYS[ov[0].meet[0]]}</span>`);
    if (full) badges.push(`<span class="badge b-muted">${s.waitlist ? `Full · WL ${s.waitlist}` : 'Full'}</span>`);
    if (!full && seats <= 3) badges.push(`<span class="badge b-warn">Only ${seats} left</span>`);
    if (opt) badges.push(`<span class="badge b-opt">${ic('bookmark', 'sm')}${esc(optTitle(opt))}</span>`);
    return `<li><button class="sec ${full ? 'is-full' : ''} ${ip ? 'is-plan' : ''}" data-act="preview" data-arg="${k}" data-fid="sec-${k}" aria-pressed="${S.preview === k}"
      aria-label="${c.code} Section ${id}, ${secDaysLong(k)} ${span(s.m[0][1], s.m[0][2])}, ${full ? (s.waitlist ? `full, ${s.waitlist} on waitlist` : 'full') : seats + ' seats'}${ov.length && !ip ? ', overlaps ' + clashName(ov[0]) : ''}${ip ? ', in my plan' : ''}. ${S.preview === k ? 'Press again to close the preview.' : 'Press to preview.'}">
      <span class="nm">Section ${id}</span><span class="seats">${ic('users', 'sm')}${full ? '0 seats' : seats + ' seats'}</span>
      <span class="tm">${secTimes(k)}</span><span class="badges">${badges.join('')}</span></button></li>`;
  }).join('');
  const chips = Object.values(COURSES).map(x => {
    const on = x.code === S.active; const p = planOf(x.code);
    return `<button class="chip" data-act="chip" data-arg="${x.code}" data-fid="chip-${x.code}" aria-pressed="${on}" data-tip="${x.title}${p ? ' · Section ' + sid(p) + ' in my plan' : ''}">${p ? ic('check', 'sm') : ''}${x.code}</button>`;
  }).join('');
  return `<section class="panel" aria-labelledby="lh">
    <div class="panel-h"><h2 id="lh">Course search</h2></div>
    <button class="search" data-act="search" data-fid="search-btn" aria-keyshortcuts="/">${ic('search')}<span>Search courses</span><kbd aria-hidden="true">/</kbd></button>
    <div class="crs" role="group" aria-label="Courses with sections">${chips}</div>
    <div class="course-h" data-k="ch-${c.code}"><h3><span class="code-inl">${c.code}</span>${c.title}</h3><p>${c.req} · ${c.ids.length} sections${pk ? ' · <b class="t-plan">Section ' + sid(pk) + ' in my plan</b>' : ''}</p></div>
    <ul class="sections" data-k="secs-${c.code}" aria-label="${c.code} teaching sections">${items}</ul></section>`;
}

/* ----- centre: timetable ----- */
function blocksFor(day: number): string {
  const pv = S.preview, hv = S.hover; const showPv = !!pv && !inPlan(pv); const pvCode = pv ? codeOf(pv) : null;
  const out: string[] = [];
  // blocks are placed in percent of the 08:00–18:00 day, so the grid can take any height the viewport allows
  const pct = (a: number) => +((a - T(8, 0)) / 600 * 100).toFixed(3);
  const pos = (a: number, b: number) => `top:calc(${pct(a)}% + 2px);height:calc(${+(pct(b) - pct(a)).toFixed(3)}% - 4px)`;
  const ovIdx = new Set<string>();
  // overlap composites: the class already there on the left, the previewed section hatched on the right
  if (showPv) {
    overlapsOf(pv!).forEach(o => {
      if (o.meet[0] !== day) return;
      ovIdx.add(`${o.course.code}|${o.with[1]}`);
      const t = span(Math.max(o.meet[1], o.with[1]), Math.min(o.meet[2], o.with[2])); const lk = o.course.locked, ip = o.course.inplan;
      out.push(`<div class="blk ${lk ? 'locked' : ip ? 'plan' : 'planned'} sbs-l" data-k="ovl-${o.course.code}-${o.with[1]}" style="${pos(o.with[1], o.with[2])}" data-tip="${clashName(o)}${o.course.title ? ' ' + o.course.title : ''} · ${lk ? 'locked' : ip ? 'in my plan' : 'planned'} · ${span(o.with[1], o.with[2])}"><div class="t1">${lk ? ic('lock', 'sm') : ip ? ic('check', 'sm') : ''}</div><div class="t2">${o.course.code.slice(3)}</div></div>`);
      out.push(`<div class="blk ovpv sbs-r" data-k="ovr-${pv}-${o.meet[1]}" style="${pos(o.meet[1], o.meet[2])}" data-tip="${fullName(pv!)} overlaps it ${t}"><div class="t1">${ic('alert', 'sm')}</div><div class="t2" style="font-weight:650">${sid(pv!)}</div></div>`);
    });
  }
  activeBase().forEach(c => c.m.forEach(m => {
    if (m[0] !== day || ovIdx.has(`${c.code}|${m[1]}`)) return;
    out.push(`<div class="blk ${c.locked ? 'locked' : 'planned'}" data-k="b-${c.code}-${m[1]}" style="${pos(m[1], m[2])}" data-tip="${c.code}${c.title ? ' ' + c.title : ''} · ${c.locked ? 'locked · ' : ''}${DAYS[m[0]]} ${span(m[1], m[2])}">
      ${c.locked ? `<div class="tag">${ic('lock', 'sm')}<span class="tw">Locked</span></div>` : ''}<div class="t1">${c.code}</div><div class="t2">${span(m[1], m[2])}</div></div>`);
  }));
  // planned sections, one per course; the one a preview would replace is shown as replaced
  for (const [code, k] of Object.entries(S.plan)) {
    SECTIONS[k].m.forEach(m => {
      if (m[0] !== day || ovIdx.has(`${code}|${m[1]}`)) return; const replacing = showPv && pvCode === code;
      out.push(`<div class="blk ${replacing ? 'removed' : 'plan'}${!replacing && S._justAccepted === code ? ' accepted' : ''}" data-k="p-${k}-${m[1]}" style="${pos(m[1], m[2])}" data-tip="${fullName(k)} · ${COURSES[code].title} · ${replacing ? 'would be replaced' : 'in my plan'}">
      <div class="tag">${replacing ? ic('replace', 'sm') + '<span class="tw">Replaced</span>' : ic('check', 'sm') + '<span class="tw">In my plan</span>'}</div><div class="t1">${code} · ${sid(k)}</div><div class="t2">${span(m[1], m[2])}</div></div>`);
    });
  }
  if (showPv) {
    const ovs = overlapsOf(pv!);
    SECTIONS[pv!].m.forEach(m => {
      if (m[0] !== day) return; if (ovs.some(o => o.meet === m)) return;
      out.push(`<div class="blk preview" data-k="pv-${pv}-${m[1]}" style="${pos(m[1], m[2])}" data-tip="${fullName(pv!)} · ${COURSES[pvCode!].title} · preview"><div class="tag">${ic('eye', 'sm')}<span class="tw">Preview</span></div><div class="t1">${pvCode} · ${sid(pv!)}</div><div class="t2">${span(m[1], m[2])}</div></div>`);
    });
  }
  if (hv && hv !== pv) {
    SECTIONS[hv].m.forEach(m => {
      if (m[0] !== day) return;
      out.push(`<div class="blk hover" data-k="hv-${hv}-${m[1]}" style="${pos(m[1], m[2])}"><div class="tag">${ic('swap', 'sm')}<span class="tw">Alternative</span></div><div class="t1">${codeOf(hv)} · ${sid(hv)}</div><div class="t2">${span(m[1], m[2])}</div></div>`);
    });
  }
  return out.join('');
}

function ledgerHTML(): string {
  const target = S.hover || S.preview; const changing = !!target && !inPlan(target);
  const base = halfState(null); const nxt = changing ? halfState(target) : base;
  const rows = [0, 1].map(k => `<div class="lrow"><div class="lab">${k ? 'PM' : 'AM'}</div>${DAYS.map((_d, di) => {
    const i = di * 2 + k; const a = base[i], b = nxt[i];
    const st = !a && b ? 'closes' : a && !b ? 'opens' : b ? 'busy' : 'free';
    const word = { free: 'free', busy: 'busy', closes: 'would be taken', opens: 'would be freed' }[st];
    const icon = ({ free: 'check', closes: 'minus', opens: 'plus' } as Record<string, string>)[st];
    return `<div class="lc ${st}" data-tip="${halfName(i)} ${word}">${icon ? ic(icon, 'xs') : ''}<span class="sr-only">${halfName(i)} ${word}</span></div>`;
  }).join('')}</div>`).join('');
  const fa = base.filter(v => !v).length, fb = nxt.filter(v => !v).length; let sum: string;
  if (changing) {
    const df = diffHalf(null, target);
    const words = [df.closes.length ? 'takes ' + listNames(df.closes) : '', df.opens.length ? 'frees ' + listNames(df.opens) : ''].filter(Boolean).join(' · ') || 'no change to your free half-days';
    sum = `<span class="lt">Free half-days</span><span class="big">${fa}${fa !== fb ? ` <span class="to">→ ${fb}</span>` : ''}</span><span>${words}</span>`;
  } else sum = `<span class="lt">Free half-days</span><span class="big">${fa}</span><span>${listNames(freeList(null))}</span>`;
  return `<div class="ledger" role="group" aria-label="Free half-days this week"><p class="ledger-sum">${sum}</p>${rows}</div>`;
}

function legendHTML(): string {
  const items: [string, string][] = [['planned', 'Planned'], ['locked', 'Locked']]; const pv = !!S.preview && !inPlan(S.preview);
  if (Object.keys(S.plan).length) items.push(['plan', 'In my plan']);
  if (pv) items.push(['preview', 'Preview']);
  if (pv && overlapsOf(S.preview!).length) items.push(['overlap', 'Overlap']);
  return `<div class="legend" aria-label="Legend">${items.map(([k, l]) => `<span><i class="sw sw-${k}"></i>${l}</span>`).join('')}</div>`;
}

function statusBar(): string {
  // one fixed 44px slot: idle, in-plan or preview content swaps inside it, the week below never moves
  const pv = S.preview;
  if (!pv || inPlan(pv)) {
    const ks = Object.values(S.plan);
    const inner = ks.length
      ? `${ic('check')}<span class="sb-t"><strong>Showing your plan</strong><span class="sb-s">${ks.map(k => codeOf(k) + ' ' + sid(k)).join(', ')}${S.updatedAt ? ' · updated ' + nowLabel(S.updatedAt) : ''}</span></span>`
      : `${ic('eye')}<span class="sb-t"><strong>No preview</strong><span class="sb-s">Choose a section to see it on your week</span></span>`;
    return `<div class="statusbar ${ks.length ? 'inplan' : 'idle'}" role="region" aria-label="Preview status"><div class="sb-in" data-k="sb-${ks.length ? 'plan' : 'idle'}">${inner}</div></div>`;
  }
  const ov = overlapsOf(pv), full = seatsOf(pv) === 0; const rep = planOf(codeOf(pv));
  const canUse = !ov.length && !full;
  return `<div class="statusbar ${ov.length ? 'danger' : ''}" role="region" aria-label="Preview status"><div class="sb-in" data-k="sb-${pv}">
    ${ic(ov.length ? 'alert' : 'eye')}<span class="sb-t"><strong>Previewing ${fullName(pv)}</strong><span class="sb-s">${ov.length ? (ov[0].course.locked ? 'Overlaps a locked class' : 'Overlaps ' + clashName(ov[0])) : full ? 'Section is full' : rep ? 'Would replace Section ' + sid(rep) : 'Not in your plan'}</span></span><span class="grow"></span>
    ${canUse ? `<button class="btn btn-secondary btn-sm" data-act="saveOption" data-fid="sb-save">${ic('bookmark', 'sm')}Save as option</button><button class="btn btn-primary btn-sm" data-act="use" data-fid="sb-use">Use this section</button>` : S.drawer ? '' : `<button class="btn btn-primary btn-sm" data-act="alts" data-fid="sb-alts">Find alternative sections</button>`}
    <button class="xbtn" data-act="closePreview" data-fid="sb-close" aria-label="Close preview" data-tip="Close preview · Esc">${ic('x')}</button></div></div>`;
}

function coachHTML(): string {
  return S.tipSeen ? '' : `<div class="coach" role="note">${ic('info', 'sm')}<span>Previews never change your plan. Save the week as an option to compare later, or use this section.</span><button class="btn btn-sm" data-act="tipOk" data-fid="tip-ok">Got it</button></div>`;
}

function dpKey(): string {
  if (S.course) return `c-${S.course}`;
  const pv = S.preview; if (pv && !inPlan(pv)) return `pv-${pv}`;
  const pk = planOf(S.active); return pk ? `plan-${pk}` : `idle-${S.active}`;
}

/** The week for screen readers: the visual grid is aria-hidden, this table carries the structure. */
function srTable(): string {
  type Row = [day: number, start: number, course: string, state: string, end: number];
  const pv = S.preview && !inPlan(S.preview) ? S.preview : null;
  const pvCode = pv ? codeOf(pv) : null;
  // a planned section that the preview would replace is announced as such, matching the "Replaced" block on the grid
  const state = (c: { locked?: boolean; inplan?: boolean; code: string }) =>
    c.locked ? 'Locked' : c.inplan ? (c.code === pvCode ? 'In my plan, would be replaced' : 'In my plan') : 'Planned';
  const rows: Row[] = weekWith(null).map(e => [e.m[0], e.m[1], `${e.c.code}${e.c.sec ? ' Section ' + e.c.sec : ''}${e.c.title ? ' ' + e.c.title : ''}`, state(e.c), e.m[2]]);
  if (pv) {
    const ovs = overlapsOf(pv);
    SECTIONS[pv].m.forEach((m: Meeting) => {
      const o = ovs.find(x => x.meet === m);
      rows.push([m[0], m[1], fullName(pv), o ? `Preview, overlaps ${clashName(o)}` : 'Preview', m[2]]);
    });
  }
  rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return `<table class="sr-only"><caption>Your week</caption><thead><tr><th scope="col">Day</th><th scope="col">Time</th><th scope="col">Course</th><th scope="col">State</th></tr></thead><tbody>${rows.map(r => `<tr><td>${DAYS_LONG[r[0]]}</td><td>${span(r[1], r[4])}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>`;
}

function centreCol(): string {
  const hours: string[] = []; for (let i = 0; i <= 10; i++) hours.push(`<span style="top:${i * 10}%">${pad(8 + i)}:00</span>`);
  return `<section class="panel" aria-labelledby="th">
    <div class="tt-head"><h2 id="th">Weekly timetable</h2>${legendHTML()}</div>
    ${statusBar()}
    <div class="grid-wrap">
      ${ledgerHTML()}
      <div class="days" aria-hidden="true"><div></div>${DAYS.map(d => `<div>${d}</div>`).join('')}</div>
      <div class="grid" aria-hidden="true"><div class="hours">${hours.join('')}</div>${DAYS.map((_d, i) => `<div class="col">${blocksFor(i)}</div>`).join('')}</div>
      ${srTable()}
    </div></section>`;
}

/* ----- right: degree progress and decision panel ----- */
function degreeHTML(): string {
  const c = COURSES[S.active]; const pk = planOf(c.code);
  const pv = !!S.preview && !inPlan(S.preview) && codeOf(S.preview) === c.code && eligible(S.preview);
  const w = (x: number) => (Math.min(x, c.need) / c.need * 100).toFixed(2) + '%';
  return `<div class="degree" data-open="${S.degreeOpen}">
    <button data-act="degree" data-fid="deg" aria-expanded="${S.degreeOpen}"><span class="lbl">${c.req}</span><span class="val">${c.done} of ${c.need} completed${pk ? ' · 1 planned' : pv ? ' · +1 if added' : ''}</span>${ic('chev', 'sm chev')}</button>
    <div class="bar" aria-hidden="true"><i class="done" style="width:${w(c.done)}"></i>${pk ? `<i class="plan" style="width:${w(1)}"></i>` : pv ? `<i class="pv" style="width:${w(1)}"></i>` : ''}</div>
    ${S.degreeOpen ? `<div class="more">BS Computer Science (sample study plan). ${c.code} ${c.title} counts toward the “${c.req}” requirement. Planned courses count once you complete them.</div>` : '<div style="height:14px"></div>'}
  </div>`;
}

function rightCol(): string {
  return `<section class="panel" data-k="col-decision" aria-labelledby="dh">${degreeHTML()}<div class="dp" data-k="dp-${dpKey()}">${decisionHTML()}</div></section>`;
}

function costLines(target: string): string {
  const df = diffHalf(null, target); const out: string[] = [];
  if (df.closes.length) out.push(`<div class="r"><b class="lose">Takes</b><span>${listNames(df.closes)}</span></div>`);
  if (df.opens.length) out.push(`<div class="r"><b class="gain">Frees</b><span>${listNames(df.opens)}</span></div>`);
  out.push(`<div class="r"><b>Still free</b><span>${listNames(freeList(target))}</span></div>`);
  return out.join('');
}

function decisionHTML(): string {
  const term = activeTerm();
  // a fixed plan course (no sections to choose from)
  if (S.course) {
    const c = activeBase().find(b => b.code === S.course);
    if (c) {
      return `<h2 id="dh">${c.code}${c.title ? ' · ' + c.title : ''}</h2>${c.locked ? `<span class="badge b-muted">${ic('lock', 'sm')}Locked</span>` : ''}
        <div class="fact"><span class="k">Meets</span><span class="v">${c.m.map(m => DAYS[m[0]]).join(' / ')} · ${span(c.m[0][1], c.m[0][2])}</span></div>
        <p>${c.locked ? 'Compulsory in your study plan. It stays fixed while you plan. You can change locked classes in Term setup or with your advisor.' : 'Already in your planning timetable.'}</p>
        <div class="actions"><button class="btn btn-secondary btn-block" data-act="pickCourse" data-arg="${S.active}" data-fid="back-sec">${ic('back', 'sm')}Back to ${S.active} sections</button></div>`;
    }
  }
  const pv = S.preview;
  if (pv && !inPlan(pv)) {
    const s = SECTIONS[pv]; const c = COURSES[s.code]; const ov = overlapsOf(pv); const seats = seatsOf(pv); const full = seats === 0;
    if (ov.length) {
      const o = ov[0]; const lk = o.course.locked; const t = span(Math.max(o.meet[1], o.with[1]), Math.min(o.meet[2], o.with[2]));
      return `<h2 id="dh" class="danger">Overlaps ${lk ? 'a locked class' : 'a class in your plan'}</h2>
        <div class="fact"><span class="k">${c.code} · Section ${s.id}</span><span class="v">${secTimes(pv)}</span></div>
        <p>Section ${s.id} and ${clashName(o).replace('locked ', '')} both meet on ${DAYS_LONG[o.meet[0]]}, ${t}. ${lk ? `${o.course.code} is locked, so choose another ${c.code} section.` : `Choose another ${c.code} section, or change ${o.course.code} first.`}</p>
        <ul class="checks"><li class="ok">${ic('check', 'sm')}Prerequisite met</li>${full ? `<li class="no">${ic('alert', 'sm')}Full · 0 seats${s.waitlist ? ` · ${s.waitlist} on waitlist` : ''}</li>` : `<li class="ok">${ic('check', 'sm')}${seats} seats</li>`}<li class="no">${ic('alert', 'sm')}Overlaps ${o.course.code} on ${DAYS[o.meet[0]]}</li></ul>
        ${coachHTML()}<div class="actions"><button class="btn btn-primary btn-block" data-act="alts" data-fid="dp-alts">Find alternative sections${ic('arrow', 'sm')}</button>
        <button class="btn btn-secondary btn-block" aria-disabled="true" aria-describedby="why-use" disabled>Use this section</button>
        <p class="why" id="why-use">${ic('info', 'sm')}Unavailable while it overlaps ${lk ? 'a locked class' : o.course.code}.</p>
        <button class="btn btn-text" data-act="closePreview" data-fid="dp-close">Close preview</button></div>`;
    }
    if (full) return `<h2 id="dh">Section ${s.id} is full</h2>
        <div class="fact"><span class="k">${c.code} · Section ${s.id}</span><span class="v">${secTimes(pv)}</span></div>
        <dl class="facts">
          <div><dt>SIS waitlist (sample)</dt><dd>${s.waitlist ? `${s.waitlist} students ahead on the waitlist.` : 'Waitlist active in SIS.'} Seats released by students who drop go to the waitlist first.</dd></div>
          <div><dt>Registration window</dt><dd>Opens ${term.opens} (sample)</dd></div>
        </dl>
        ${coachHTML()}<div class="actions"><button class="btn btn-primary btn-block" data-act="alts" data-fid="dp-alts">See sections that fit${ic('arrow', 'sm')}</button>
        <button class="btn btn-secondary btn-block" data-act="simulateRelease" data-arg="${pv}" data-fid="dp-release">${ic('plus', 'sm')}Simulate seat release (+1 seat)</button>
        <button class="btn btn-text" data-act="closePreview" data-fid="dp-close">Close preview</button></div>`;
    return `<h2 id="dh">Section ${s.id}</h2>
      <div class="fact"><span class="k">${c.code} · ${c.title}</span><span class="v">${secTimes(pv)}</span></div>
      <ul class="checks"><li class="ok">${ic('check', 'sm')}Prerequisite met</li><li class="ok">${ic('check', 'sm')}No overlaps with your classes</li><li class="${seats <= 3 ? 'warn' : 'ok'}">${ic(seats <= 3 ? 'alert' : 'check', 'sm')}${seats <= 3 ? 'Only ' + seats + ' seat' + (seats === 1 ? '' : 's') + ' left' : seats + ' seats open'}${S.released[pv] ? ' (simulated release)' : ''}</li></ul>
      <div><h3 class="sub-h">What changes in your week</h3><div class="change">${costLines(pv)}</div></div>
      ${coachHTML()}<div class="actions"><button class="btn btn-primary btn-block" data-act="use" data-fid="dp-use">Use this section</button>
      <button class="btn btn-secondary btn-block" data-act="saveOption" data-fid="dp-save">${ic('bookmark', 'sm')}Save as option</button>
      <button class="btn btn-text" data-act="closePreview" data-fid="dp-close">Close preview</button></div>`;
  }
  const c = COURSES[S.active]; const pk = planOf(c.code);
  if (pk) {
    const s = SECTIONS[pk]; const seats = seatsOf(pk); const last = S.history[S.history.length - 1]; const prev = last && last.code === c.code ? last : null;
    const planCount = Object.keys(S.plan).length;
    return `<h2 id="dh" class="ok">${ic('check')} Section ${s.id} is in your plan</h2>
      <p>This updates your planning timetable only. You still need to register in SIS.</p>
      <ol class="steps" aria-label="Next step">
        <li><div><div class="st">Register ${c.code} · Section ${s.id} in SIS</div><div class="sd">${secTimes(pk)}</div><div class="step-btns"><button class="btn btn-secondary btn-sm" data-act="sis" data-fid="sis">${ic('ext', 'sm')}Open SIS</button><button class="btn btn-text btn-sm" data-act="openSummary" data-fid="dp-summary">${ic('cal', 'sm')}Ready for SIS (${planCount})</button></div></div></li>
      </ol>
      <dl class="facts"><div><dt>Registration window</dt><dd>${term.window} (sample)</dd></div>
        <div><dt>${seats <= 3 ? 'Only ' + seats + ' seat' + (seats === 1 ? '' : 's') + ' left' : seats + ' seats left'}</dt><dd>${seats <= 3 ? 'Register as soon as the window opens.' : 'Seats can change before your window opens.'}</dd></div></dl>
      <div class="actions">
        ${prev ? `<div class="note">${ic('undo', 'sm')}<span>Previous plan: ${prev.prev ? 'Section ' + sid(prev.prev) : 'no ' + c.code + ' section'}. <button class="btn btn-link" data-act="restore" data-fid="restore">Restore</button></span></div>` : ''}
        <button class="btn btn-secondary btn-block" data-act="tab" data-arg="options" data-fid="to-opt">${ic('cols', 'sm')}Review saved options</button></div>`;
  }
  return `<h2 id="dh">Choose a section</h2>
    <p>Select a ${c.code} section to preview its meetings on your week. Previews never change your plan.</p>
    <ol class="flow" aria-label="How a section reaches your plan">
      <li><i class="sw sw-preview" aria-hidden="true"></i><div><b>Preview</b><span>Dashed on your week. Nothing is saved.</span></div></li>
      <li><i class="sw sw-option" aria-hidden="true"></i><div><b>Saved option</b><span>Saved in Options to compare weeks.</span></div></li>
      <li><i class="sw sw-plan" aria-hidden="true"></i><div><b>In my plan</b><span>After you accept. Register in SIS next.</span></div></li></ol>
    <p class="muted">The free-time strip above the timetable shows which mornings and afternoons stay free.</p>`;
}

/* ----- right (replaces the decision panel): alternatives drawer ----- */
function drawerHTML(): string {
  const term = activeTerm();
  const c = COURSES[S.preview ? codeOf(S.preview) : S.active]; const pk = planOf(c.code);
  const keys = c.ids.map(id => `${c.code}-${id}`);
  const from = S.preview && codeOf(S.preview) === c.code && overlapsOf(S.preview).length ? S.preview : pk;
  const ok = keys.filter(eligible).filter(k => k !== pk);
  const bad = keys.filter(k => !eligible(k) && k !== pk);
  return `<aside class="panel drawer-in" data-k="col-alts" aria-labelledby="drh">
    <div class="ov-h"><div><h2 id="drh">${!ok.length ? 'No other section fits' : ok.length === 1 ? '1 section fits' : ok.length + ' sections fit'} your week</h2><p>${c.code} · ${c.title} · prerequisite met for all · not yet completed</p></div>
      <button class="xbtn" data-act="closeDrawer" data-fid="dr-close" aria-label="Close alternatives">${ic('x')}</button></div>
    <div class="ov-b">
      ${ok.length ? '' : `<p class="muted">No other ${c.code} section fits your week right now. Change a planned course first, or watch for seats released in SIS.</p>`}
      ${ok.map(k => {
        const s = SECTIONS[k]; const seats = seatsOf(k); const df = diffHalf(null, k);
        return `<div class="alt" data-hover="${k}">
          <div><div class="nm">Section ${s.id}</div><div class="tm">${secTimes(k)}</div></div>
          <button class="btn btn-secondary btn-sm go" data-act="swap" data-arg="${k}" data-fid="alt-${k}" aria-label="Compare Section ${s.id} with ${from ? 'Section ' + sid(from) : 'your week'}">${ic('swap', 'sm')}Compare</button>
          <div class="badges"><span class="badge b-plan">${ic('check', 'sm')}No overlap</span>${seats <= 3 ? `<span class="badge b-warn">Only ${seats} seat${seats === 1 ? '' : 's'}</span>` : `<span class="badge b-muted">${seats} seats</span>`}</div>
          <div class="cost">${ic('cal', 'sm')}<span>${df.closes.length ? '<b>Takes</b> ' + listNames(df.closes) + ' · ' : ''}<b>Free</b> ${listNames(freeList(k))}</span></div></div>`;
      }).join('')}
      ${bad.length ? `<h3>Not available</h3>` : ''}
      ${bad.map(k => {
        const s = SECTIONS[k]; const seats = seatsOf(k); const ov = overlapsOf(k);
        return `<div class="excl"><div class="nm">Section ${s.id} · ${secTimes(k)}</div>
          ${ov.length ? `<div class="no">${ic('alert', 'sm')}<span>Overlaps ${clashName(ov[0])} on ${DAYS_LONG[ov[0].meet[0]]}, ${span(ov[0].with[1], ov[0].with[2])}.</span></div>` : ''}
          ${seats === 0 ? `<div>Full · 0 seats${s.waitlist ? ` · ${s.waitlist} on SIS waitlist` : ''}. Registration opens ${term.opens} (sample).</div>` : ''}</div>`;
      }).join('')}
      ${ok.length ? `<p class="muted" style="margin:4px 0 0">Hover over or focus a section to see it on your timetable.</p>` : ''}
    </div></aside>`;
}
