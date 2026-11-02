import type { Challenge } from './db';

export type FundedPhaseKey =
  | 'phase4_funded_day1'
  | 'phase5_funded_day2'
  | 'phase6_funded_day3'
  | 'phase7_funded_day4'
  | 'phase8_funded_day5'
  | 'funded_day6'
  | 'funded_day7'
  | 'funded_day8'
  | 'funded_day9'
  | 'funded_day10'
  | 'funded_day11'
  | 'funded_day12'
  | 'funded_day13'
  | 'funded_day14'
  | 'funded_day15';

export const FUNDED_PHASE_FIELDS: Array<{
  key: FundedPhaseKey;
  shortLabel: string;
  label: string;
  dayNumber: number;
}> = [
  { key: 'phase4_funded_day1', shortLabel: 'F1', label: 'Funded J1', dayNumber: 1 },
  { key: 'phase5_funded_day2', shortLabel: 'F2', label: 'Funded J2', dayNumber: 2 },
  { key: 'phase6_funded_day3', shortLabel: 'F3', label: 'Funded J3', dayNumber: 3 },
  { key: 'phase7_funded_day4', shortLabel: 'F4', label: 'Funded J4', dayNumber: 4 },
  { key: 'phase8_funded_day5', shortLabel: 'F5', label: 'Funded J5', dayNumber: 5 },
  { key: 'funded_day6', shortLabel: 'F6', label: 'Funded J6', dayNumber: 6 },
  { key: 'funded_day7', shortLabel: 'F7', label: 'Funded J7', dayNumber: 7 },
  { key: 'funded_day8', shortLabel: 'F8', label: 'Funded J8', dayNumber: 8 },
  { key: 'funded_day9', shortLabel: 'F9', label: 'Funded J9', dayNumber: 9 },
  { key: 'funded_day10', shortLabel: 'F10', label: 'Funded J10', dayNumber: 10 },
  { key: 'funded_day11', shortLabel: 'F11', label: 'Funded J11', dayNumber: 11 },
  { key: 'funded_day12', shortLabel: 'F12', label: 'Funded J12', dayNumber: 12 },
  { key: 'funded_day13', shortLabel: 'F13', label: 'Funded J13', dayNumber: 13 },
  { key: 'funded_day14', shortLabel: 'F14', label: 'Funded J14', dayNumber: 14 },
  { key: 'funded_day15', shortLabel: 'F15', label: 'Funded J15', dayNumber: 15 },
];

export const EXTRA_FUNDED_KEYS: FundedPhaseKey[] = [
  'funded_day6',
  'funded_day7',
  'funded_day8',
  'funded_day9',
  'funded_day10',
  'funded_day11',
  'funded_day12',
  'funded_day13',
  'funded_day14',
  'funded_day15',
];

export function getEvaluationTotal(c: Challenge): number {
  return (c.phase2_day1 || 0) + (c.phase3_day2 || 0);
}

export function getFundedTotal(c: Challenge): number {
  return FUNDED_PHASE_FIELDS.reduce((sum, field) => sum + (c[field.key] || 0), 0);
}

export function getChallengeTotal(c: Challenge): number {
  return (
    (c.cost || 0) +
    getEvaluationTotal(c) +
    getFundedTotal(c) +
    (c.phase9_payout || 0)
  );
}

export function getAllChallengePhaseValues(c: Challenge): Array<number | null | undefined> {
  return [
    c.phase2_day1,
    c.phase3_day2,
    ...FUNDED_PHASE_FIELDS.map((f) => c[f.key]),
    c.phase9_payout,
  ];
}

export function getDailyChallengePhaseValues(c: Challenge): Array<number | null | undefined> {
  return [
    c.phase2_day1,
    c.phase3_day2,
    ...FUNDED_PHASE_FIELDS.map((f) => c[f.key]),
  ];
}

export function hasPositiveChallengePhase(c: Challenge): boolean {
  return getAllChallengePhaseValues(c).some((val) => val !== null && val !== undefined && val > 0);
}

export function getChallengeDailyLosses(c: Challenge): number {
  return getDailyChallengePhaseValues(c).reduce<number>((sum, val) => {
    if (typeof val === 'number' && val < 0) {
      return sum + Math.abs(val);
    }
    return sum;
  }, 0);
}

