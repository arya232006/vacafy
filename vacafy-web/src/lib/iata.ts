// Minimal local IATA fallback for common cities (extend as needed)
export type IataEntry = { code: string; name: string; country?: string };

const IATA_LOCAL: IataEntry[] = [
  { code: 'DEL', name: 'New Delhi', country: 'IN' },
  { code: 'BOM', name: 'Mumbai', country: 'IN' },
  { code: 'BLR', name: 'Bengaluru', country: 'IN' },
  { code: 'MAA', name: 'Chennai', country: 'IN' },
  { code: 'HYD', name: 'Hyderabad', country: 'IN' },
  { code: 'CCU', name: 'Kolkata', country: 'IN' },
  { code: 'GOI', name: 'Goa', country: 'IN' },
  { code: 'PNQ', name: 'Pune', country: 'IN' },
  { code: 'AMD', name: 'Ahmedabad', country: 'IN' },
  { code: 'COK', name: 'Kochi', country: 'IN' },
  { code: 'NYC', name: 'New York', country: 'US' },
  { code: 'LON', name: 'London', country: 'GB' },
  { code: 'PAR', name: 'Paris', country: 'FR' },
  { code: 'SFO', name: 'San Francisco', country: 'US' },
];

export function findLocalAirports(query: string): IataEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  // If three letters, prioritize exact code match
  if (/^[a-z]{3}$/i.test(q)) {
    const exact = IATA_LOCAL.filter(a => a.code.toLowerCase() === q);
    if (exact.length) return exact;
  }
  // Otherwise search by name or leading code
  return IATA_LOCAL.filter(a =>
    a.code.toLowerCase().startsWith(q) || a.name.toLowerCase().includes(q)
  ).slice(0, 10);
}
