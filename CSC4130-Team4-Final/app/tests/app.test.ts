/* Smoke test: boot the real app in jsdom and walk Task 2 (overlap → alternative → accept → undo). */
import { beforeAll, describe, expect, it } from 'vitest';
import html from '../index.html?raw';

const click = (sel: string) => {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`not found: ${sel}`);
  el.click();
};
const text = (sel: string) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

beforeAll(async () => {
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script'));
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} })) as never;
  localStorage.clear();
  await import('../src/main');
});

describe('PlanPlayground app', () => {
  it('renders the workspace with the planning-tool label', () => {
    expect(text('#top')).toContain('Planning tool · not registration');
    expect(document.querySelectorAll('.sections .sec')).toHaveLength(5);
  });

  it('flags Section C as overlapping before it is clicked', () => {
    expect(text('[data-fid="sec-CSC3150-C"]')).toContain('Overlaps CSC3170');
  });

  it('walks Task 2: overlap → alternatives → compare → accept → undo', () => {
    click('[data-fid="sec-CSC3150-C"]');
    expect(text('#dh')).toBe('Overlaps a locked class');

    click('[data-fid="dp-alts"]');
    expect(text('#drh')).toBe('3 sections fit your week');

    click('[data-fid="alt-CSC3150-A"]');
    expect(text('#swh')).toBe('Replace Section C with Section A?');

    click('[data-fid="sw-use"]');
    expect(text('#rvh')).toBe('Update your plan with CSC3150 · Section A?');

    click('[data-fid="rv-accept"]');
    expect(text('#dh')).toContain('Section A is in your plan');
    expect(JSON.parse(localStorage.getItem('planplayground-v4-courses')!).plan).toEqual({ CSC3150: 'CSC3150-A' });

    click('[data-act="toastAct"]'); // Undo
    expect(text('#dh')).toBe('Choose a section');
    expect(text('.toast')).toContain('Change undone');
  });

  it('saves an option, renames it, and shows it on the Options page', () => {
    click('[data-fid="sec-CSC3150-A"]');
    click('[data-fid="dp-save"]');
    expect(text('[data-fid="tab-opt"]')).toContain('1');
    click('[data-fid="tab-opt"]');
    expect(text('.opt h3')).toBe('Option 1 · CSC3150 Section A');

    click('[data-fid="ren-o1"]');
    const input = document.querySelector<HTMLInputElement>('[data-fid="ren-in-o1"]')!;
    input.value = 'Free Fri AM';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    click('[data-fid="ren-ok-o1"]');
    expect(text('.opt h3')).toBe('Free Fri AM · CSC3150 Section A');
  });

  it('returns to alternatives drawer when Escape is pressed on the swap dialog', () => {
    click('[data-fid="tab-ws"]');
    click('[data-fid="sec-CSC3150-C"]');
    click('[data-fid="dp-alts"]');
    click('[data-fid="alt-CSC3150-A"]');
    expect(text('#swh')).toBe('Replace Section C with Section A?');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(text('#drh')).toBe('3 sections fit your week');
    click('[data-fid="dr-close"]');
  });

  it('shows waitlist info on Section E and allows simulating a seat release', () => {
    click('[data-fid="sec-CSC3150-E"]');
    expect(text('#dh')).toBe('Section E is full');
    expect(text('.dp')).toContain('7 students ahead');

    click('[data-fid="dp-release"]');
    expect(text('#dh')).toBe('Section E');
    expect(text('.dp')).toContain('Only 1 seat left');
    click('[data-fid="dp-close"]');
  });

  it('updates term and locked classes via Setup and shows planned courses in Ready for SIS', () => {
    click('[data-fid="setup-btn"]');
    expect(text('#sth')).toContain('Term');
    click('[data-fid="term-spring-2027"]');
    expect(text('[data-fid="setup-btn"]')).toContain('Spring 2027');
    click('[data-fid="setup-done"]');

    click('[data-fid="sec-CSC3150-A"]');
    click('[data-fid="dp-use"]');
    click('[data-fid="rv-accept"]');

    click('[data-fid="sis-summary-btn"]');
    expect(text('#smh')).toBe('Ready for SIS · Spring 2027');
    expect(text('#overlay')).toContain('CSC3150 · Section A');
    click('[data-fid="sum-close"]');
  });
});
