/* Modal overlays: swap (before / after), review, course search, setup, Ready for SIS summary, and help. */
import { BASE, BASE_TITLES, COURSES, DAYS, DAYS_LONG, MAX_OPTIONS, SECTIONS, TERMS } from '../../data/catalog';
import { S } from '../../state/store';
import {
  activeBase, activeTerm, clashName, codeOf, diffHalf, esc, freeList, ic, inPlan, listNames, overlapsOf, planOf, seatsOf, secTimes, sid, span,
} from '../helpers';
import { miniWeek } from './options';

export function swapHTML(): string {
  const to = S.swap!.to; const s = SECTIONS[to]; const c = COURSES[s.code]; const pk = planOf(s.code);
  const pv = S.preview;
  const from = pv && pv !== to && codeOf(pv) === s.code && overlapsOf(pv).length ? pv : pk;
  const fromOv = from && !inPlan(from) ? overlapsOf(from) : []; const df = diffHalf(null, to);
  const gains: string[] = [];
  if (fromOv.length) gains.push(`${DAYS_LONG[fromOv[0].meet[0]]} ${span(fromOv[0].with[1], fromOv[0].with[2])} no longer overlaps ${clashName(fromOv[0])}`);
  if (df.opens.length) gains.push('frees ' + listNames(df.opens));
  const loses = df.closes.length ? ['takes ' + listNames(df.closes)] : ['no free half-day is lost'];
  const cap = (g: string) => g[0].toUpperCase() + g.slice(1);
  return `<div class="scrim" data-act="closeSwap"></div>
  <div class="dialog" data-k="ov-swap" role="dialog" aria-modal="true" aria-labelledby="swh">
    <div class="ov-h"><div><h2 id="swh">${from ? `Replace Section ${sid(from)} with Section ${s.id}?` : `Add Section ${s.id} to your week?`}</h2><p>${c.code} · ${c.title}</p></div>
      <button class="xbtn" data-act="closeSwap" data-fid="sw-close" aria-label="Close">${ic('x')}</button></div>
    <div class="ov-b">
      <div class="pair">
        <div class="mini-card"><div class="cap"><span class="k">Before</span><span class="v">${from ? 'Section ' + sid(from) : 'Current week'}</span><span class="tm">${from ? secTimes(from) : ''}</span></div>${miniWeek(from)}</div>
        <div class="mini-card"><div class="cap"><span class="k">After</span><span class="v" style="color:var(--primary)">Section ${s.id}</span><span class="tm">${secTimes(to)}</span></div>${miniWeek(to)}</div>
      </div>
      <dl class="gl"><dt class="g">Gain</dt><dd>${gains.length ? gains.map(cap).join('. ') + '.' : 'No new free time.'}</dd>
      <dt class="l">Give up</dt><dd>${loses.map(cap).join('. ')}.</dd>
      <dt>Eligibility</dt><dd>Prerequisite met · ${seatsOf(to) <= 3 ? '<b class="t-warn">only ' + seatsOf(to) + ' seat' + (seatsOf(to) === 1 ? '' : 's') + ' left</b>' : seatsOf(to) + ' open seats'} · no overlaps</dd></dl>
    </div>
    <div class="ov-f"><button class="btn btn-text" data-act="swapBack" data-fid="sw-back">${ic('back', 'sm')}Back to alternatives</button><span class="grow"></span>
      <button class="btn btn-secondary" data-act="saveOption" data-arg="${to}" data-fid="sw-save">${ic('bookmark', 'sm')}Save as option</button>
      <button class="btn btn-primary" data-act="use" data-arg="${to}" data-arg2="swap" data-fid="sw-use">Use this section</button></div>
  </div>`;
}

export function reviewHTML(): string {
  const sec = S.review!.sec; const s = SECTIONS[sec]; const c = COURSES[s.code]; const pk = planOf(s.code);
  const seats = seatsOf(sec);
  const base = activeBase();
  const others = Object.entries(S.plan).filter(([code]) => code !== s.code);
  const rows = base.map(b => `<tr><td>${b.code}${b.title ? ' · ' + b.title : ''}${b.locked ? ' · <span style="color:var(--muted)">Locked</span>' : ''}</td><td>${b.m.map(m => DAYS[m[0]]).join(' / ')} · ${span(b.m[0][1], b.m[0][2])}</td></tr>`).join('')
    + others.map(([code, k]) => `<tr><td>${code} · ${COURSES[code].title} · Section ${sid(k)}</td><td>${secTimes(k)}</td></tr>`).join('');
  return `<div class="scrim" data-act="reviewBack"></div>
  <div class="dialog narrow" data-k="ov-review" role="dialog" aria-modal="true" aria-labelledby="rvh">
    <div class="ov-h"><div><h2 id="rvh">Update your plan with ${c.code} · Section ${s.id}?</h2><p>${base.length + others.length + 1} courses in the resulting plan</p></div>
      <button class="xbtn" data-act="reviewBack" data-fid="rv-close" aria-label="Back">${ic('x')}</button></div>
    <div class="ov-b">
      <table class="list"><tbody><tr class="new"><td><b>${c.code} · Section ${s.id}</b> <span class="badge b-plan" style="margin-left:6px">New</span>${pk && pk !== sec ? ` <span class="muted">replaces Section ${sid(pk)}</span>` : ''}</td><td><b>${secTimes(sec)}</b></td></tr>${rows}</tbody></table>
      ${seats <= 3 ? `<div class="note warn">${ic('alert', 'sm')}<span><b>Only ${seats} seat${seats === 1 ? '' : 's'} left.</b> Register in SIS as soon as your window opens.</span></div>` : ''}
      <div class="note">${ic('info', 'sm')}<span><b>This updates your planning timetable only.</b> You still need to register in SIS. You can undo this change.</span></div>
    </div>
    <div class="ov-f"><span class="grow"></span><button class="btn btn-secondary" data-act="reviewBack" data-fid="rv-back">Back</button>
      <button class="btn btn-primary" data-act="accept" data-fid="rv-accept">Accept and update plan</button></div>
  </div>`;
}

interface CmdItem { code: string; title: string; req: string; s: string; plan?: boolean; lock?: boolean; g: string }

/** Search results for the current query, grouped. */
export function cmdItems(): CmdItem[] {
  const q = (S._q || '').trim().toLowerCase();
  const cat: CmdItem[] = [
    ...Object.values(COURSES).map(c => { const pk = planOf(c.code); return { code: c.code, title: c.title, req: c.req, s: pk ? 'Section ' + sid(pk) + ' in my plan' : c.ids.length + ' sections', plan: !!pk, g: 'Courses with sections' }; }),
    ...activeBase().filter(b => b.title).map(b => ({ code: b.code, title: b.title, req: '', s: b.locked ? 'Locked' : 'Planned', lock: b.locked, g: 'Your other classes' })),
  ];
  return cat.filter(c => !q || `${c.code} ${c.title} ${c.req}`.toLowerCase().includes(q));
}

export function searchHTML(): string {
  const res = cmdItems(); const qi = Math.min(S._qi || 0, Math.max(res.length - 1, 0));
  let g = '', i = 0;
  const rows = res.map(c => {
    const head = c.g !== g ? `<li class="cmd-g" role="presentation">${c.g}</li>` : ''; g = c.g; const idx = i++;
    return head + `<li class="cmd-item" role="option" id="cmd-${c.code}" data-idx="${idx}" aria-selected="${idx === qi}" data-act="pickCourse" data-arg="${c.code}">
      <span class="code">${c.code}</span><span class="t">${c.title}</span><span class="s${c.plan ? ' t-plan' : ''}">${c.lock ? ic('lock', 'sm') : c.plan ? ic('check', 'sm') : ''}${c.s}</span></li>`;
  }).join('');
  return `<div class="scrim" data-act="closeSearch"></div>
  <div class="dialog cmd" data-k="ov-search" role="dialog" aria-modal="true" aria-label="Search courses">
    <div class="cmd-in">${ic('search')}<input class="cmd-input" data-input="q" data-fid="search-in" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-autocomplete="list" ${res.length ? `aria-activedescendant="cmd-${res[qi].code}"` : ''} placeholder="Search by code, title or requirement" value="${esc(S._q || '')}" autocomplete="off" spellcheck="false" aria-label="Course code, title or requirement"><kbd>Esc</kbd></div>
    <ul class="cmd-list" id="cmd-list" role="listbox" aria-label="Courses">${rows || `<li class="cmd-empty">No course matches “${esc(S._q)}”. Try a code such as CSC3100.</li>`}</ul>
    <div class="cmd-f"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span class="end">Sample catalogue for this prototype</span></div>
  </div>`;
}

export function setupHTML(): string {
  const term = activeTerm();
  const terms = TERMS.map(t => `<button class="term-opt" data-act="setTerm" data-arg="${t.id}" data-fid="term-${t.id}" aria-pressed="${t.id === S.term}"><b>${t.label}</b><span>Window: ${t.window}</span></button>`).join('');
  const rows = BASE.map(b => {
    const on = S.baseIds.includes(b.code);
    const locked = S.lockedIds.includes(b.code);
    const title = b.title || BASE_TITLES[b.code] || '';
    const times = `${b.m.map(m => DAYS[m[0]]).join(' / ')} · ${span(b.m[0][1], b.m[0][2])}`;
    return `<li class="setup-row ${on ? '' : 'is-off'}">
      <label class="setup-chk"><input type="checkbox" data-change="toggleBase" data-arg="${b.code}" data-fid="base-${b.code}" ${on ? 'checked' : ''}>
        <span><b>${b.code}</b>${title ? ' · ' + title : ''}<small>${times}</small></span></label>
      <button class="btn btn-xs ${locked ? 'btn-primary' : 'btn-secondary'}" data-act="toggleLock" data-arg="${b.code}" data-fid="lock-${b.code}" aria-pressed="${locked}" ${on ? '' : 'disabled aria-disabled="true"'}>${ic('lock', 'sm')}${locked ? 'Locked' : 'Lock'}</button>
    </li>`;
  }).join('');
  return `<div class="scrim" data-act="closeSetup"></div>
  <div class="dialog narrow" data-k="ov-setup" role="dialog" aria-modal="true" aria-labelledby="sth">
    <div class="ov-h"><div><h2 id="sth">Term &amp; current classes</h2><p>Choose your term and mark compulsory classes that cannot move (simulated import).</p></div>
      <button class="xbtn" data-act="closeSetup" data-fid="setup-close" aria-label="Close setup">${ic('x')}</button></div>
    <div class="ov-b">
      <h3>1. Term</h3>
      <div class="term-grid" role="group" aria-label="Academic term">${terms}</div>
      <h3>2. Current classes (${S.baseIds.length} loaded · ${S.lockedIds.length} locked)</h3>
      <p class="muted">Uncheck a class to remove it from your starting week, or toggle <b>Locked</b> for compulsory classes.</p>
      <ul class="setup-list">${rows}</ul>
      <div class="note">${ic('info', 'sm')}<span>Registration window for <b>${term.label}</b>: ${term.window} (sample). Changes update your timetable and overlap checks right away.</span></div>
    </div>
    <div class="ov-f"><button class="btn btn-text" data-act="reset" data-fid="setup-reset">${ic('undo', 'sm')}Reset defaults</button><span class="grow"></span>
      <button class="btn btn-primary" data-act="closeSetup" data-fid="setup-done">Done</button></div>
  </div>`;
}

export function summaryHTML(): string {
  const term = activeTerm();
  const planned = Object.entries(S.plan);
  const base = activeBase();
  const pRows = planned.map(([code, k]) => {
    const seats = seatsOf(k);
    return `<tr><td><b>${code} · Section ${sid(k)}</b><div class="sub">${COURSES[code].title}</div></td><td>${secTimes(k)}</td><td>${seats <= 3 ? `<span class="t-warn">Only ${seats} left</span>` : `${seats} seats`}</td></tr>`;
  }).join('');
  const bRows = base.map(b => `<tr><td>${b.code}${b.title ? ' · ' + b.title : ''}${b.locked ? ' <span class="badge b-muted" style="margin-left:4px">' + ic('lock', 'sm') + 'Locked</span>' : ''}</td><td>${b.m.map(m => DAYS[m[0]]).join(' / ')} · ${span(b.m[0][1], b.m[0][2])}</td><td class="muted">Existing</td></tr>`).join('');
  return `<div class="scrim" data-act="closeSummary"></div>
  <div class="dialog narrow" data-k="ov-summary" role="dialog" aria-modal="true" aria-labelledby="smh">
    <div class="ov-h"><div><h2 id="smh">Ready for SIS · ${term.label}</h2><p>${planned.length ? `${planned.length} section${planned.length === 1 ? '' : 's'} to register · ${base.length} existing classes` : 'No sections added to your plan yet'}</p></div>
      <button class="xbtn" data-act="closeSummary" data-fid="sum-close" aria-label="Close Ready for SIS summary">${ic('x')}</button></div>
    <div class="ov-b">
      <dl class="facts">
        <div><dt>Registration window (sample)</dt><dd>${term.window}</dd></div>
        <div><dt>Free half-days in this week</dt><dd>${listNames(freeList(null))}</dd></div>
      </dl>
      <h3>Sections to register in SIS</h3>
      ${planned.length
        ? `<table class="list"><tbody>${pRows}</tbody></table>`
        : `<div class="note">${ic('info', 'sm')}<span>You have not accepted any section into your plan yet. Preview a section and choose <b>Use this section</b> to add it here.</span></div>`}
      <h3>Your other classes</h3>
      <table class="list"><tbody>${bRows || '<tr><td colspan="3" class="muted">No existing classes loaded.</td></tr>'}</tbody></table>
      <div class="note">${ic('info', 'sm')}<span><b>Planning summary only.</b> PlanPlayground never registers classes for you — use this list when your SIS window opens.</span></div>
    </div>
    <div class="ov-f">
      <button class="btn btn-secondary" data-act="exportIcs" data-fid="sum-ics">${ic('download', 'sm')}Export .ics</button>
      <button class="btn btn-secondary" data-act="printSummary" data-fid="sum-print">${ic('print', 'sm')}Print</button>
      <span class="grow"></span>
      <button class="btn btn-primary" data-act="sis" data-fid="sum-sis">${ic('ext', 'sm')}Open SIS</button>
    </div>
  </div>`;
}

export function helpHTML(): string {
  return `<div class="scrim" data-act="closeHelp"></div>
  <aside class="drawer" data-k="ov-help" role="dialog" aria-modal="true" aria-labelledby="hph">
    <div class="ov-h"><div><h2 id="hph">How PlanPlayground works</h2><p>Plan your week here, then register in SIS.</p></div><button class="xbtn" data-act="closeHelp" data-fid="help-close" aria-label="Close help">${ic('x')}</button></div>
    <div class="ov-b">
      <ol class="help-steps"><li><div><b>Preview a section.</b> Its meetings appear on your timetable. Nothing is saved.</div></li>
      <li><div><b>Save weeks as options, or use one.</b> Compare up to ${MAX_OPTIONS} saved options side by side.</div></li>
      <li><div><b>Accept, then register in SIS.</b> Accepting updates your planning timetable and can be undone.</div></li></ol>
      <h3>What the blocks mean</h3>
      <div class="gloss"><i class="sw sw-preview"></i><span><b>Preview</b>: dashed outline. You are only looking.</span>
      <i class="sw sw-plan"></i><span><b>In my plan</b>: green with a check. Still needs SIS registration.</span>
      <i class="sw sw-locked"></i><span><b>Locked</b>: compulsory class with a lock. Change it with your advisor.</span>
      <i class="sw sw-planned"></i><span><b>Planned</b>: your other classes.</span>
      <i class="sw sw-overlap"></i><span><b>Overlap</b>: red outline with the shared time.</span></div>
      <h3>Free-time strip</h3><p class="muted">Each day has a morning (AM) and afternoon (PM) cell. A blue cell with a minus would be taken by the section you preview, a green cell with a plus would be freed, and a check means the half-day stays free.</p>
      <h3>Keyboard</h3><div class="gloss"><kbd>Tab</kbd><span>Move between controls</span><kbd>Enter</kbd><span>Preview a section, press again to close</span><kbd>↑ ↓</kbd><span>Move between sections or alternatives</span><kbd>← →</kbd><span>Move between course chips</span><kbd>Esc</kbd><span>Close the open panel or dialog</span><kbd>/</kbd><span>Search courses</span><kbd>?</kbd><span>Open this help</span></div>
      <h3>Prototype data</h3><p class="muted">Courses, seats and the registration window are sample values. Your options and plan are kept in this browser only.</p>
      <div><button class="btn btn-secondary btn-sm" data-act="reset" data-fid="reset">${ic('undo', 'sm')}Reset sample data</button></div>
    </div></aside>`;
}
