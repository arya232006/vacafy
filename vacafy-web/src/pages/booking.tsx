import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Typography } from '../components';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { apiFetch, getApiBase } from '../lib/api';
import { findLocalAirports } from '../lib/iata';

// Helpers for logos and durations
const airlineLogoUrl = (code: string, size = 40) => `https://pics.avs.io/${size}/${size}/${code}.png`;
const fmtIsoDuration = (iso?: string) => {
  if (!iso) return '';
  if (!iso.startsWith('PT')) return iso;
  const h = (iso.match(/(\d+)H/) || [])[1];
  const m = (iso.match(/(\d+)M/) || [])[1];
  return `${h ? `${h}h` : ''} ${m ? `${m}m` : ''}`.trim();
};
const isoToMins = (iso?: string) => {
  if (!iso || !iso.startsWith('PT')) return 0;
  const d = parseInt(((iso.match(/(\d+)D/) || [])[1]) || '0', 10);
  const h = parseInt(((iso.match(/(\d+)H/) || [])[1]) || '0', 10);
  const m = parseInt(((iso.match(/(\d+)M/) || [])[1]) || '0', 10);
  return d * 24 * 60 + h * 60 + m;
};
const mins = (ms: number) => Math.max(0, Math.round(ms / 60000));
const fmtMins = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;

function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

export default function BookingPage() {
  const { show } = useToast();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [adults, setAdults] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [travelClass, setTravelClass] = useState<string>('ECONOMY');
  const [status, setStatus] = useState<any>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [originFocused, setOriginFocused] = useState(false);
  const [destFocused, setDestFocused] = useState(false);
  const [originHint, setOriginHint] = useState<string>('');
  const [destHint, setDestHint] = useState<string>('');
  const [sortBy, setSortBy] = useState<'price'|'duration'|'departure'|'stops'>('price');
  const [stopsFilter, setStopsFilter] = useState<'ALL'|'NONSTOP'|'ONE'|'TWO_PLUS'>('ALL');
  const [airlineFilter, setAirlineFilter] = useState<string[]>([]);
  const [maxDuration, setMaxDuration] = useState<number | null>(null); // minutes
  const [fareOpen, setFareOpen] = useState<{open: boolean; offer: any|null}>({ open: false, offer: null });

  const dOrigin = useDebounced(origin);
  const dDest = useDebounced(destination);

  const paymentReady = !!(status && ((status.stripeConfigured ?? status.stripeAvailable) || status.razorpayConfigured));

  // Load status and last search prefs
  useEffect(() => {
  apiFetch('/booking/ping').then(setStatus).catch(() => setStatus(null));
    try {
      const saved = JSON.parse(localStorage.getItem('vacafy_booking_prefs') || 'null');
      if (saved) {
        setOrigin(saved.origin || '');
        setDestination(saved.destination || '');
        setDate(saved.date || '');
        setAdults(saved.adults || 1);
        setTravelClass(saved.travelClass || 'ECONOMY');
      } else {
        // default date to one week ahead
        const dt = new Date();
        dt.setDate(dt.getDate() + 7);
        const yyyy = dt.getFullYear();
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const dd = String(dt.getDate()).padStart(2, '0');
        setDate(`${yyyy}-${mm}-${dd}`);
      }
    } catch {}
  }, []);

  // Persist search prefs
  useEffect(() => {
    const payload = { origin, destination, date, adults, travelClass };
    try { localStorage.setItem('vacafy_booking_prefs', JSON.stringify(payload)); } catch {}
  }, [origin, destination, date, adults, travelClass]);

  async function resolveCity(q: string) {
    const local = findLocalAirports(q);
    try {
      const r = await apiFetch(`/booking/resolve-city?q=${encodeURIComponent(q)}`);
      const arr = (r?.results ?? r?.data ?? r) as any[];
      const remote = Array.isArray(arr) ? arr
        .map((it) => ({
          code: (it.code || it.iataCode || it.airportCode || '').toString().toUpperCase(),
          name: it.name || it.detailedName || it.cityName || it.address?.cityName || '',
          country: it.country || it.address?.countryName || it.address?.countryCode || '',
        }))
        .filter((x) => x.code) : [];
      // Merge remote + local fallback (dedupe by code)
      const merged = [...remote, ...local];
      const seen = new Set<string>();
      return merged.filter(a => (seen.has(a.code) ? false : (seen.add(a.code), true)));
    } catch (e) {
      console.warn('City resolve failed, using local IATA fallback', e);
      return local;
    }
  }

  function needsResolve(s: string) { return !(s.trim().length === 3 && /^[A-Za-z]{3}$/i.test(s)); }

  async function normalizeCity(s: string) {
    const v = s.trim();
    if (!v) throw new Error('Enter a city');
    const isThree = v.length === 3 && /^[A-Za-z]{3}$/i.test(v);
    const matches = await resolveCity(v);
    if (isThree) {
      const code = v.toUpperCase();
      if (matches.some(m => String(m.code).toUpperCase() === code)) return code;
      throw new Error(`Unknown IATA code: ${code}`);
    }
    if (!matches.length) throw new Error(`Could not resolve city: ${v}`);
    return String(matches[0].code || '').toUpperCase();
  }

  async function searchFlights(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const o = await normalizeCity(origin);
      const d = await normalizeCity(destination);
  const res = await apiFetch(`/booking/flights?origin=${o}&destination=${d}&date=${date}&adults=${adults}&travelClass=${encodeURIComponent(travelClass)}`);
      const carriers = res?.dictionaries?.carriers ?? {};
      const locations = res?.dictionaries?.locations ?? {};
      const aircraftDict = res?.dictionaries?.aircraft ?? {};
      const data = Array.isArray(res) ? res : res?.data ?? [];
  const mapped = data.map((offer: any) => {
      const it = offer.itineraries?.[0] || {};
      const segs = it.segments || [];
      const first = segs[0] || {};
      const last = segs[segs.length - 1] || {};
      const validating = offer.validatingAirlineCodes?.[0];
      const primaryCode = first.carrierCode || validating;

      // Detailed segments
      const segments = segs.map((s: any) => {
        const depAt = s?.departure?.at ? new Date(s.departure.at) : null;
        const arrAt = s?.arrival?.at ? new Date(s.arrival.at) : null;
        const segDur = s.duration
          ? fmtIsoDuration(s.duration)
          : depAt && arrAt
            ? fmtMins(mins(arrAt.getTime() - depAt.getTime()))
            : '';
        return {
          carrierCode: s.carrierCode,
          airline: carriers[s.carrierCode] || s.carrierCode,
          flightNumber: `${s.carrierCode || ''}${s.number || ''}`,
          aircraftCode: s.aircraft?.code,
          aircraft: s.aircraft?.code ? (aircraftDict?.[s.aircraft.code] || s.aircraft.code) : undefined,
          from: s?.departure?.iataCode,
          to: s?.arrival?.iataCode,
          depart: depAt ? depAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--',
          arrive: arrAt ? arrAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--',
          duration: segDur,
        };
      });

      // Layovers between segments
      const layovers = [] as Array<{
        airport?: string;
        minutes: number;
        duration: string;
        changeAirline: boolean;
        changeAircraft: boolean;
        fromCarrier?: string;
        toCarrier?: string;
        fromAircraft?: string;
        toAircraft?: string;
      }>;
      for (let i = 0; i < segs.length - 1; i++) {
        const a = segs[i];
        const b = segs[i + 1];
        const arrAt = a?.arrival?.at ? new Date(a.arrival.at) : null;
        const depNext = b?.departure?.at ? new Date(b.departure.at) : null;
        const diffM = arrAt && depNext ? mins(depNext.getTime() - arrAt.getTime()) : 0;
        const changeAirline = a.carrierCode !== b.carrierCode;
        const changeAircraft = (a.aircraft?.code && b.aircraft?.code) ? a.aircraft.code !== b.aircraft.code : false;
        layovers.push({
          airport: a?.arrival?.iataCode,
          minutes: diffM,
          duration: fmtMins(diffM),
          changeAirline,
          changeAircraft,
          fromCarrier: carriers[a.carrierCode] || a.carrierCode,
          toCarrier: carriers[b.carrierCode] || b.carrierCode,
          fromAircraft: a.aircraft?.code ? (aircraftDict?.[a.aircraft.code] || a.aircraft.code) : undefined,
          toAircraft: b.aircraft?.code ? (aircraftDict?.[b.aircraft.code] || b.aircraft.code) : undefined,
        });
      }

      const uniqueCarriers: string[] = Array.from(new Set(segs.map((s: any) => s.carrierCode).filter(Boolean)));
      const airlineLabel = uniqueCarriers.length <= 1 ? (carriers[primaryCode] || primaryCode || 'Airline') : 'Multiple airlines';

      // Baggage info (best-effort): many APIs include travelerPricings with fareDetailsBySegment
      const includedBags = (()=>{
        const tp = Array.isArray(offer.travelerPricings) ? offer.travelerPricings[0] : null;
        const seg0 = tp?.fareDetailsBySegment?.[0];
        const bags = seg0?.includedCheckedBags?.quantity ?? seg0?.includedCheckedBags?.weight ?? null;
        return bags;
      })();

      return {
        id: offer.id,
        price: Math.round(parseFloat(offer.price?.total || '0')) || 0,
        currency: offer.price?.currency || 'USD',
        duration: fmtIsoDuration(it.duration),
        durationMins: isoToMins(it.duration),
        departure: first?.departure?.at ? new Date(first.departure.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--',
        arrival: last?.arrival?.at ? new Date(last.arrival.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--',
        segments,
        layovers,
        uniqueCarriers,
        airlineLabel,
        stops: Math.max(0, segs.length - 1),
        raw: offer,
        includedBags,
      };
      });
      setOffers(mapped);
      if (!mapped.length) show('No flights found for your criteria', 'info');
      else show(`Found ${mapped.length} offer${mapped.length>1?'s':''}`, 'success');
    } catch (err: any) {
      console.error(err);
      setOffers([]);
      setError(err?.message || 'Failed to fetch flights. Try different dates or routes.');
      show('Flight search failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  const [originOptions, setOriginOptions] = useState<any[]>([]);
  const [destOptions, setDestOptions] = useState<any[]>([]);

  useEffect(() => {
    if (dOrigin.trim().length >= 2) {
      resolveCity(dOrigin).then(setOriginOptions).catch(() => setOriginOptions([]));
    } else {
      setOriginOptions([]);
    }
  }, [dOrigin]);
  useEffect(() => {
    if (dDest.trim().length >= 2) {
      resolveCity(dDest).then(setDestOptions).catch(() => setDestOptions([]));
    } else {
      setDestOptions([]);
    }
  }, [dDest]);

  return (
  <div className="min-h-screen bg-gradient-to-br from-sky-50 via-purple-50 to-pink-50 animate-fade">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Typography variant="h1">Book Your Journey</Typography>
            <div className="mt-1 text-sm text-gray-600">Looking for a place to stay? <Link to="/hotels" className="text-blue-600 hover:text-blue-700 underline">Search hotels</Link></div>
          </div>
          <Link to="/"><span className="text-sm text-blue-600 hover:text-blue-700">← Back to Home</span></Link>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 pb-10">
  <Card variant="elevated" className="sticky top-4 backdrop-blur-sm bg-white/85 animate-scale">
        {status && (
          <div className={`p-3 rounded mb-4 ${paymentReady ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
            <Typography variant="caption">Booking Status: {paymentReady ? 'Payment Ready' : 'Demo Mode'}</Typography>
          </div>
        )}
        {error && (
          <div className="p-3 rounded mb-4 bg-red-50 text-red-700 border border-red-200">{error}</div>
        )}
        <form onSubmit={searchFlights} className="grid grid-cols-1 lg:grid-cols-6 gap-4">
          <div className="relative lg:col-span-2">
            <label className="block text-sm font-medium mb-1">From</label>
            <input
              autoComplete="off"
              className="w-full px-3 py-2 border rounded"
              placeholder="CCU or Kolkata"
              value={origin}
              onChange={(e)=>setOrigin(e.target.value)}
              onFocus={()=>setOriginFocused(true)}
              onBlur={async ()=>{
                setTimeout(()=>setOriginFocused(false), 120);
                const v = origin.trim(); if (!v) { setOriginHint(''); return; }
                try{
                  const list = await resolveCity(v);
                  const code = (v.length===3 && /^[A-Za-z]{3}$/i.test(v)) ? v.toUpperCase() : (list[0]?.code || '').toUpperCase();
                  const name = list.find((it:any)=> String(it.code).toUpperCase()===code)?.name || list[0]?.name || '';
                  const country = list.find((it:any)=> String(it.code).toUpperCase()===code)?.country || list[0]?.country || '';
                  setOriginHint(code ? `${code}${name?` — ${name}`:''}${country?` (${country})`:''}` : '');
                }catch{ setOriginHint(''); }
              }}
            />
            {originHint && <div className="mt-1 text-xs text-gray-600">{originHint}</div>}
            {originFocused && (originOptions.length > 0 || (needsResolve(dOrigin) && dOrigin.trim().length>=2)) && (
              <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-60 overflow-auto animate-slide-down">
                {originOptions.map((o,i)=> {
                  const code = (o.code || '').toString().toUpperCase();
                  const name = o.name || '';
                  const country = o.country || '';
                  return (
                    <button type="button" key={code + name + i} className="px-3 py-2 w-full text-left hover:bg-gray-50" onMouseDown={() => { setOrigin(code); setOriginOptions([]); }}>
                      <b>{code}</b> — {name} {country?`(${country})`:''}
                    </button>
                  );
                })}
                {!originOptions.length && needsResolve(dOrigin) && dOrigin.trim().length>=2 && (
                  <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
                )}
              </div>
            )}
          </div>
          <div className="flex items-end justify-center">
            <button
              type="button"
              className="mt-6 inline-flex items-center justify-center px-3 py-2 rounded border bg-white hover:bg-gray-50 text-gray-700"
              title="Swap"
              onClick={() => { const o = origin; setOrigin(destination); setDestination(o); }}
            >
              ⇄
            </button>
          </div>
          <div className="relative lg:col-span-2">
            <label className="block text-sm font-medium mb-1">To</label>
            <input
              autoComplete="off"
              className="w-full px-3 py-2 border rounded"
              placeholder="DEL or Delhi"
              value={destination}
              onChange={(e)=>setDestination(e.target.value)}
              onFocus={()=>setDestFocused(true)}
              onBlur={async ()=>{
                setTimeout(()=>setDestFocused(false), 120);
                const v = destination.trim(); if (!v) { setDestHint(''); return; }
                try{
                  const list = await resolveCity(v);
                  const code = (v.length===3 && /^[A-Za-z]{3}$/i.test(v)) ? v.toUpperCase() : (list[0]?.code || '').toUpperCase();
                  const name = list.find((it:any)=> String(it.code).toUpperCase()===code)?.name || list[0]?.name || '';
                  const country = list.find((it:any)=> String(it.code).toUpperCase()===code)?.country || list[0]?.country || '';
                  setDestHint(code ? `${code}${name?` — ${name}`:''}${country?` (${country})`:''}` : '');
                }catch{ setDestHint(''); }
              }}
            />
            {destHint && <div className="mt-1 text-xs text-gray-600">{destHint}</div>}
            {destFocused && (destOptions.length > 0 || (needsResolve(dDest) && dDest.trim().length>=2)) && (
              <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-60 overflow-auto animate-slide-down">
                {destOptions.map((o,i)=> {
                  const code = (o.code || '').toString().toUpperCase();
                  const name = o.name || '';
                  const country = o.country || '';
                  return (
                    <button type="button" key={code + name + i} className="px-3 py-2 w-full text-left hover:bg-gray-50" onMouseDown={() => { setDestination(code); setDestOptions([]); }}>
                      <b>{code}</b> — {name} {country?`(${country})`:''}
                    </button>
                  );
                })}
                {!destOptions.length && needsResolve(dDest) && dDest.trim().length>=2 && (
                  <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
                )}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Date</label>
            <input type="date" className="w-full px-3 py-2 border rounded" value={date} onChange={(e)=>setDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Adults</label>
            <select className="w-full px-3 py-2 border rounded" value={adults} onChange={(e)=>setAdults(parseInt(e.target.value))}>
              {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Class</label>
            <div className="flex flex-wrap gap-2">
              {['ECONOMY','PREMIUM_ECONOMY','BUSINESS','FIRST'].map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={()=>setTravelClass(c)}
                  className={`px-3 py-2 rounded border text-sm ${travelClass===c ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'}`}
                >
                  {c.replace('_',' ')}
                </button>
              ))}
            </div>
          </div>
          <div className="md:col-span-4 lg:col-span-6">
            <Button type="submit" disabled={loading}>{loading ? 'Searching…' : 'Search Flights'}</Button>
          </div>
        </form>
        {/* Controls above results: sort and filters */}
        <ResultsToolbar
          offers={offers}
          sortBy={sortBy}
          setSortBy={setSortBy}
          stopsFilter={stopsFilter}
          setStopsFilter={setStopsFilter}
          airlineFilter={airlineFilter}
          setAirlineFilter={setAirlineFilter}
          maxDuration={maxDuration}
          setMaxDuration={setMaxDuration}
        />

        <div className="mt-4 animate-fade-up">
          {loading ? (
            <div className="space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="border rounded p-4 animate-pulse bg-white/60">
                  <div className="flex items-center justify-between">
                    <div className="h-6 w-40 bg-gray-200 rounded" />
                    <div className="h-7 w-24 bg-gray-200 rounded" />
                  </div>
                  <div className="mt-3 h-4 w-64 bg-gray-200 rounded" />
                </div>
              ))}
            </div>
          ) : filteredAndSortedOffers(offers, sortBy, stopsFilter, airlineFilter, maxDuration).length ? (
            <div className="space-y-4">
              {filteredAndSortedOffers(offers, sortBy, stopsFilter, airlineFilter, maxDuration).map((o: any, idx: number) => (
                <div key={o.id} className="border rounded p-4 bg-white/90 animate-fade-up interactive-card" style={{ animationDelay: `${idx * 60}ms` }}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        {o.uniqueCarriers.map((c: string, idx: number) => (
                          <img
                            key={c+idx}
                            src={airlineLogoUrl(c, 64)}
                            alt={c}
                            title={c}
                            className="h-8 w-auto object-contain"
                            onError={(e)=>{(e.currentTarget as HTMLImageElement).style.display='none';}}
                          />
                        ))}
                      </div>
                      <div>
                        <Typography variant="h4">{o.airlineLabel}</Typography>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="inline-flex items-center rounded-full bg-gray-100 text-gray-700 px-2 py-0.5 text-xs">
                            {o.segments.length - 1 === 0 ? 'Direct' : `${o.segments.length - 1} stop${o.segments.length - 1 > 1 ? 's' : ''}`}
                          </span>
                          <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-xs">{o.duration}</span>
                          <span className="inline-flex items-center rounded-full bg-purple-50 text-purple-700 px-2 py-0.5 text-xs">{travelClass.replace('_',' ')}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <Typography variant="h3" className="text-blue-600">{o.currency} {o.price}</Typography>
                      <Typography variant="caption" className="text-gray-500">{o.departure} → {o.arrival}</Typography>
                      <div className="mt-2 flex items-center gap-2 justify-end">
                        <Button type="button" variant="outline" onClick={() => setFareOpen({ open: true, offer: o })}>Fare</Button>
                        <Button type="button" disabled={!paymentReady} onClick={() => startCheckout(o, show)}>{paymentReady ? 'Book' : 'Demo only'}</Button>
                      </div>
                      {o.includedBags != null && (
                        <div className="mt-2 text-xs text-gray-600">Checked bags: {String(o.includedBags)}</div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 border-t pt-4 space-y-3">
                    {o.segments.map((s: any, idx: number) => (
                      <div key={idx}>
                        <div className="flex items-start gap-3">
                          <img
                            src={airlineLogoUrl(s.carrierCode, 56)}
                            alt={s.carrierCode}
                            className="h-6 w-auto object-contain mt-1"
                            onError={(e)=>{(e.currentTarget as HTMLImageElement).style.display='none';}}
                          />
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-semibold">{s.airline}</span>
                              <span className="text-gray-500">{s.flightNumber}</span>
                              {s.aircraft && <span className="text-gray-500">• {s.aircraft}</span>}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-sm">
                              <span>{s.depart} {s.from}</span>
                              <span>→</span>
                              <span>{s.arrive} {s.to}</span>
                              {s.duration && <span className="text-gray-500">({s.duration})</span>}
                            </div>
                          </div>
                        </div>

                        {idx < o.segments.length - 1 && (
                          <div className="ml-9 mt-2 text-xs text-gray-700 bg-gray-50 border rounded p-2">
                            <div>
                              Layover at <span className="font-medium">{o.layovers[idx].airport}</span> • {o.layovers[idx].duration}
                            </div>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {o.layovers[idx].changeAirline && (
                                <span>Change airline to <span className="font-medium">{o.layovers[idx].toCarrier}</span></span>
                              )}
                              {o.layovers[idx].changeAircraft && (
                                <span>Change aircraft{o.layovers[idx].toAircraft ? ` to ${o.layovers[idx].toAircraft}` : ''}</span>
                              )}
                              {(!o.layovers[idx].changeAirline && !o.layovers[idx].changeAircraft) && (
                                <span>No change of airline/aircraft</span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <Typography variant="h3" className="text-gray-700 mb-2">No flights yet</Typography>
              <Typography variant="caption" className="text-gray-500">Enter From, To, Date and click Search. Try another date or class if no results.</Typography>
            </div>
          )}
        </div>
      </Card>
      <FareModal fareOpen={fareOpen} setFareOpen={setFareOpen} />
      </div>
    </div>
  );
}

// Results toolbar component and helpers
function ResultsToolbar({ offers, sortBy, setSortBy, stopsFilter, setStopsFilter, airlineFilter, setAirlineFilter, maxDuration, setMaxDuration }:{
  offers: any[];
  sortBy: 'price'|'duration'|'departure'|'stops';
  setSortBy: (v: 'price'|'duration'|'departure'|'stops')=>void;
  stopsFilter: 'ALL'|'NONSTOP'|'ONE'|'TWO_PLUS';
  setStopsFilter: (v: 'ALL'|'NONSTOP'|'ONE'|'TWO_PLUS')=>void;
  airlineFilter: string[];
  setAirlineFilter: (v: string[])=>void;
  maxDuration: number | null;
  setMaxDuration: (v: number | null)=>void;
}) {
  const count = offers?.length || 0;
  const airlines: string[] = Array.from(new Set(offers.flatMap((o:any)=> o.uniqueCarriers || [])));
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="text-sm text-gray-700">{count ? `${count} offer${count>1?'s':''}` : 'No results'}</div>
      <div className="flex items-center gap-3">
        {!!airlines.length && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Airlines:</span>
            <div className="flex flex-wrap gap-2 max-w-[52ch]">
              {airlines.map(code => {
                const active = airlineFilter.includes(code);
                return (
                  <button key={code} type="button" onClick={() => {
                    if (active) setAirlineFilter(airlineFilter.filter(c=>c!==code));
                    else setAirlineFilter([...airlineFilter, code]);
                  }}
                    className={`px-2 py-1 rounded text-xs border flex items-center gap-1 ${active?'bg-blue-600 text-white border-blue-600':'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'}`}
                  >
                    <img src={airlineLogoUrl(code, 20)} alt={code} className="h-3 w-auto object-contain" onError={(e)=>{(e.currentTarget as HTMLImageElement).style.display='none';}} />
                    {code}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Stops:</span>
          {([
            {k:'ALL', label:'All'},
            {k:'NONSTOP', label:'Nonstop'},
            {k:'ONE', label:'1 stop'},
            {k:'TWO_PLUS', label:'2+ stops'},
          ] as const).map((f)=> (
            <button key={f.k} type="button" onClick={()=>setStopsFilter(f.k)}
              className={`px-2 py-1 rounded text-xs border ${stopsFilter===f.k?'bg-gray-900 text-white border-gray-900':'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Max duration:</span>
          <input type="range" min={60} max={1200} step={30}
            value={maxDuration ?? 1200}
            onChange={(e)=> setMaxDuration(parseInt(e.target.value))}
            className="w-40"
            aria-label="Maximum duration in minutes" />
          <span className="text-xs text-gray-700 w-16 tabular-nums">{fmtMins(maxDuration ?? 1200)}</span>
          <button type="button" className="text-xs text-blue-600 hover:underline" onClick={()=>setMaxDuration(null)}>Reset</button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Sort by:</span>
          <select className="px-2 py-1 border rounded text-sm" value={sortBy} onChange={(e)=> setSortBy(e.target.value as any)}>
            <option value="price">Lowest price</option>
            <option value="duration">Shortest duration</option>
            <option value="departure">Earliest departure</option>
            <option value="stops">Fewest stops</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function filteredAndSortedOffers(offers: any[], sortBy: 'price'|'duration'|'departure'|'stops', stopsFilter: 'ALL'|'NONSTOP'|'ONE'|'TWO_PLUS', airlineFilter: string[], maxDuration: number | null) {
  let arr = Array.isArray(offers) ? [...offers] : [];
  // filter by stops
  arr = arr.filter((o) => {
    const s = o.stops ?? Math.max(0, (o.segments?.length || 1) - 1);
    if (stopsFilter === 'NONSTOP') return s === 0;
    if (stopsFilter === 'ONE') return s === 1;
    if (stopsFilter === 'TWO_PLUS') return s >= 2;
    return true;
  });
  // filter by airline codes
  if (airlineFilter && airlineFilter.length) {
    arr = arr.filter((o) => (o.uniqueCarriers || []).some((c: string) => airlineFilter.includes(c)));
  }
  // filter by max duration (minutes)
  if (typeof maxDuration === 'number') {
    arr = arr.filter((o) => (o.durationMins || 0) <= maxDuration);
  }
  // sort
  arr.sort((a,b) => {
    if (sortBy === 'price') return (a.price||0) - (b.price||0);
    if (sortBy === 'duration') return (a.durationMins||0) - (b.durationMins||0);
    if (sortBy === 'stops') return (a.stops||0) - (b.stops||0);
    if (sortBy === 'departure') return timeToMinutes(a.departure) - timeToMinutes(b.departure);
    return 0;
  });
  return arr;
}

function FareModal({ fareOpen, setFareOpen }:{ fareOpen: { open: boolean; offer: any|null }, setFareOpen: (v:{open:boolean; offer:any|null})=>void }){
  const o = fareOpen.offer;
  return (
    <Modal open={fareOpen.open} onClose={()=> setFareOpen({ open:false, offer:null })} title="Fare breakdown">
      {!o ? (
        <div className="text-sm text-gray-600">No fare selected.</div>
      ) : (
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between"><span>Total</span><span className="font-semibold">{o.currency} {o.price}</span></div>
          {/* Best-effort extraction from raw price fields */}
          {o.raw?.price?.base && (
            <div className="flex items-center justify-between"><span>Base fare</span><span>{o.currency} {Math.round(parseFloat(o.raw.price.base))}</span></div>
          )}
          {o.raw?.price?.fees && Array.isArray(o.raw.price.fees) && o.raw.price.fees.length>0 && (
            <div>
              <div className="text-gray-700">Fees</div>
              <div className="ml-4 space-y-1">
                {o.raw.price.fees.map((f:any, i:number)=> (
                  <div key={i} className="flex items-center justify-between"><span>{f.type||'Fee'}</span><span>{o.currency} {Math.round(parseFloat(f.amount||'0'))}</span></div>
                ))}
              </div>
            </div>
          )}
          {o.raw?.price?.taxes && Array.isArray(o.raw.price.taxes) && o.raw.price.taxes.length>0 && (
            <div>
              <div className="text-gray-700">Taxes</div>
              <div className="ml-4 space-y-1">
                {o.raw.price.taxes.map((t:any, i:number)=> (
                  <div key={i} className="flex items-center justify-between"><span>{t.code||'Tax'}</span><span>{o.currency} {Math.round(parseFloat(t.amount||'0'))}</span></div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

async function startCheckout(o:any, show:(m:string,t?:'info'|'success'|'error')=>void){
  try{
    // Use unified apiFetch so dev goes through Vite proxy (/api) and prod uses configured base.
    const data = await apiFetch(`/booking/create-payment-intent`, {
      method:'POST',
      body: JSON.stringify({ amount: Math.round((o.price||0)*100), currency: o.currency || 'USD', description: `Flight ${o.id}` })
    });
    void data; // not used in demo
    show('Payment intent created (demo)', 'success');
    // In a full integration, we’d load Stripe.js and confirm the payment here.
  }catch(e:any){
    console.error(e);
    show(e?.message || 'Payment failed', 'error');
  }
}

function timeToMinutes(t: string) {
  if (!t || t === '--') return Number.MAX_SAFE_INTEGER;
  // Expect HH:MM 12-hour with locale; fallback NaN safe
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const hh = parseInt(m[1], 10), mm = parseInt(m[2], 10);
  return hh*60 + mm;
}
