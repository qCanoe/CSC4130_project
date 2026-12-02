import { describe, expect, it } from 'vitest';
import { BASE, T } from '../src/data/catalog';
import {
  buildIcs, clashName, diffHalf, eligible, freeList, halfName, listNames, overlaps, overlapsOf, seatsOf, takesOf, weekWith,
} from '../src/logic/schedule';

// Sample week: CSC4130 Mon/Wed 08:30, locked CSC3170 Mon/Thu 10:30, ENG2001 Tue 15:30,
// CEC3000 Wed 15:30, GEA2000 Fri 13:30. CSC3150 sections: A Tue/Thu 13:30, B Wed/Fri 10:30,
// C Mon/Wed 10:30 (overlaps CSC3170 on Mon), D Tue/Fri 09:00, E Mon/Fri 15:30 (full).

describe('overlaps', () => {
  it('detects meetings that share time on the same day', () => {
    expect(overlaps([0, T(10, 0), T(11, 0)], [0, T(10, 30), T(12, 0)])).toBe(true);
  });
  it('treats back-to-back meetings as not overlapping', () => {
    expect(overlaps([0, T(9, 0), T(10, 0)], [0, T(10, 0), T(11, 0)])).toBe(false);
  });
  it('ignores meetings on different days', () => {
    expect(overlaps([0, T(10, 0), T(11, 0)], [1, T(10, 0), T(11, 0)])).toBe(false);
  });
});

describe('overlapsOf', () => {
  it('finds the locked-class clash for CSC3150 Section C (Task 2)', () => {
    const ov = overlapsOf({}, 'CSC3150-C');
    expect(ov).toHaveLength(1);
    expect(ov[0].course.code).toBe('CSC3170');
    expect(ov[0].course.locked).toBe(true);
    expect(ov[0].meet[0]).toBe(0); // Monday
    expect(clashName(ov[0])).toBe('locked CSC3170');
  });
  it('finds no clash for Section A', () => {
    expect(overlapsOf({}, 'CSC3150-A')).toEqual([]);
  });
  it('checks against other courses already in the plan', () => {
    // CSC3100-B meets Tue/Thu 10:30; CSC3150-D meets Tue 09:00–10:20, so no clash...
    expect(overlapsOf({ CSC3100: 'CSC3100-B' }, 'CSC3150-D')).toEqual([]);
    // ...but CSC4120-A (Tue/Thu 13:30) clashes with CSC3150-A on both days
    const ov = overlapsOf({ CSC4120: 'CSC4120-A' }, 'CSC3150-A');
    expect(ov).toHaveLength(2);
    expect(clashName(ov[0])).toBe('CSC4120 Section A');
  });
  it('does not count the same course planned section as a clash (it would be replaced)', () => {
    expect(overlapsOf({ CSC3150: 'CSC3150-A' }, 'CSC3150-A')).toEqual([]);
  });
});

describe('eligible', () => {
  it('requires seats and no overlap', () => {
    expect(eligible({}, 'CSC3150-A')).toBe(true);
    expect(eligible({}, 'CSC3150-C')).toBe(false); // overlap
    expect(eligible({}, 'CSC3150-E')).toBe(false); // full
  });
});

describe('weekWith', () => {
  it('replaces the planned section of the same course', () => {
    const w = weekWith({ CSC3150: 'CSC3150-A' }, 'CSC3150-B');
    const codes = w.filter(e => e.c.code === 'CSC3150');
    expect(codes).toHaveLength(2);
    expect(codes.every(e => e.c.cand && e.c.sec === 'B')).toBe(true);
  });
});

describe('free half-days', () => {
  it('names half-days in order Mon AM … Fri PM', () => {
    expect(halfName(0)).toBe('Mon morning');
    expect(halfName(9)).toBe('Fri afternoon');
  });
  it('lists the free half-days of the starting week', () => {
    // busy: Mon AM, Tue PM, Wed AM, Wed PM, Thu AM, Fri PM
    expect(listNames(freeList({}, null))).toBe('Mon afternoon, Tue morning, Thu afternoon, Fri morning');
  });
  it('Section A takes Thu afternoon (Tue afternoon is already busy)', () => {
    const df = diffHalf({}, null, 'CSC3150-A');
    expect(df.closes.map(halfName)).toEqual(['Thu afternoon']);
    expect(df.opens).toEqual([]);
  });
  it('switching from A to B frees Thu afternoon and takes Fri morning', () => {
    const df = diffHalf({}, 'CSC3150-A', 'CSC3150-B');
    expect(df.opens.map(halfName)).toEqual(['Thu afternoon']);
    expect(df.closes.map(halfName)).toEqual(['Fri morning']);
  });
  it('takesOf compares with the week without that course', () => {
    expect(takesOf({ CSC3150: 'CSC3150-A' }, 'CSC3150-B').map(halfName)).toEqual(['Fri morning']);
  });
});

describe('simulated seat release and custom base setup', () => {
  it('makes a full waitlisted section eligible when a seat is released', () => {
    expect(seatsOf('CSC3150-E')).toBe(0);
    expect(eligible({}, 'CSC3150-E')).toBe(false);
    expect(seatsOf('CSC3150-E', { 'CSC3150-E': 1 })).toBe(1);
    expect(eligible({}, 'CSC3150-E', BASE, { 'CSC3150-E': 1 })).toBe(true);
  });

  it('clears the CSC3150-C overlap when CSC3170 is removed from base classes', () => {
    const withoutDb = BASE.filter(b => b.code !== 'CSC3170');
    expect(overlapsOf({}, 'CSC3150-C', withoutDb)).toEqual([]);
    expect(eligible({}, 'CSC3150-C', withoutDb)).toBe(true);
  });
});

describe('buildIcs', () => {
  it('emits valid VCALENDAR with VEVENT entries for base and planned classes', () => {
    const ics = buildIcs('Fall 2026', '20260907', BASE, { CSC3150: 'CSC3150-A' });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('X-WR-CALNAME:PlanPlayground (Fall 2026)');
    expect(ics).toContain('SUMMARY:CSC3150 Section A – Operating Systems');
    expect(ics).toContain('DTSTART:20260908T133000');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;COUNT=14;BYDAY=TU');
    expect(ics).toContain('END:VCALENDAR');
  });
});
