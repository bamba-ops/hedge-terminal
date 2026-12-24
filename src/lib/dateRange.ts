import type { DatePreset } from '@/components/AppNavbar';

const VALID_RANGES = new Set<DatePreset>(['all', 'month', '30d', 'ytd']);

export function parseDatePreset(raw?: string): DatePreset {
  if (raw && VALID_RANGES.has(raw as DatePreset)) {
    return raw as DatePreset;
  }
  return 'all';
}

export function getDateCutoff(preset: DatePreset): string | null {
  if (preset === 'all') return null;
  const now = new Date();
  if (preset === 'month') {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  }
  if (preset === '30d') {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    return start.toISOString().slice(0, 10);
  }
  return `${now.getFullYear()}-01-01`;
}
