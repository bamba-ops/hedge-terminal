export interface EconomicEvent {
  id: string;
  title: string;
  country: string;
  date: string; // ISO string from ForexFactory / FairEconomy
  impact: 'High' | 'Medium' | 'Low' | 'Holiday' | string;
  forecast: string;
  previous: string;
}

interface RawFairEconomyEvent {
  title?: string;
  country?: string;
  date?: string;
  impact?: string;
  forecast?: string;
  previous?: string;
}

const CALENDAR_FEEDS = [
  'https://nfs.faireconomy.media/ff_calendar_thisweek.json',
  'https://nfs.faireconomy.media/ff_calendar_nextweek.json',
];

async function fetchFeed(url: string): Promise<RawFairEconomyEvent[]> {
  try {
    const response = await fetch(url, {
      next: { revalidate: 900 }, // 15 minutes server cache
      headers: {
        Accept: 'application/json',
      },
    });
    if (!response.ok) return [];
    const raw = (await response.json()) as RawFairEconomyEvent[];
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export async function getEconomicCalendar(): Promise<EconomicEvent[]> {
  const results = await Promise.all(CALENDAR_FEEDS.map(fetchFeed));
  const combined = results.flat();

  const seen = new Set<string>();
  const events: EconomicEvent[] = [];

  for (const item of combined) {
    if (!item.title || !item.date) continue;
    const country = String(item.country || '').toUpperCase();
    const impact = String(item.impact || '');

    // Strictly USD + High Impact only
    if (country !== 'USD' || impact !== 'High') continue;

    const dedupeKey = `${item.date}|${item.title}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    events.push({
      id: dedupeKey,
      title: String(item.title),
      country,
      date: String(item.date),
      impact,
      forecast: String(item.forecast || ''),
      previous: String(item.previous || ''),
    });
  }

  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}
