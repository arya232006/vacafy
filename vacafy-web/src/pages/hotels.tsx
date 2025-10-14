import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Typography } from '../components';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { findLocalAirports } from '../lib/iata';
import { apiFetch } from '../lib/api';

function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

export default function HotelsPage() {
  const { show } = useToast();
  const [city, setCity] = useState('');
  const [adults, setAdults] = useState(2);
  const [rooms, setRooms] = useState(1);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<any[]>([]);
  const [meta, setMeta] = useState<any | null>(null);
  const [sortBy, setSortBy] = useState<'price'|'rating'|'name'|'perNight'>('price');
  const [focused, setFocused] = useState(false);
  const [options, setOptions] = useState<any[]>([]);
  const [cityHint, setCityHint] = useState<string>('');
  const [idsLimit, setIdsLimit] = useState<number>(80); // controls how many hotelIds to fetch server-side
  const [includeDemo, setIncludeDemo] = useState<boolean>(false); // if true, allow fallback sample listings
  const [manualHotelIds, setManualHotelIds] = useState<string>(""); // advanced: comma-separated hotelIds
  // filters
  const [minPrice, setMinPrice] = useState<number | ''>('');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [minStars, setMinStars] = useState<number>(0);
  const [filterBreakfast, setFilterBreakfast] = useState(false);
  const [filterFreeCancel, setFilterFreeCancel] = useState(false);
  const [filterRefundable, setFilterRefundable] = useState(false);
  const [filterWifi, setFilterWifi] = useState(false);
  const [filterPool, setFilterPool] = useState(false);
  // pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // details modal
  const [detail, setDetail] = useState<{open: boolean; item: any | null}>({ open: false, item: null });

  async function clearAmadeusToken() {
    try {
      await apiFetch('/booking/debug-clear-amadeus-token', { method: 'POST' });
      show('Amadeus token cleared. Try your search again.', 'success');
    } catch (e: any) {
      show(`Failed to clear token: ${e?.message || 'unknown error'}`, 'error');
    }
  }

  // default dates: 7 days ahead, 2 nights
  useEffect(() => {
    if (!checkIn || !checkOut) {
      const ci = new Date();
      ci.setDate(ci.getDate() + 7);
      const co = new Date(ci);
      co.setDate(co.getDate() + 2);
      const f = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      setCheckIn(f(ci));
      setCheckOut(f(co));
    }
  }, []);

  const dCity = useDebounced(city);

  function needsResolve(s: string) { return !(s.trim().length === 3 && /^[A-Za-z]{3}$/i.test(s)); }

  async function resolveCity(q: string) {
    const local = findLocalAirports(q);
    try {
      const r = await apiFetch(`/booking/resolve-city?q=${encodeURIComponent(q)}`);
      const arr = (r?.results ?? r?.data ?? r) as any[];
      const remote = Array.isArray(arr) ? arr.map((it) => ({
        code: (it.code || it.iataCode || it.airportCode || '').toString().toUpperCase(),
        name: it.name || it.detailedName || it.cityName || it.address?.cityName || '',
        country: it.country || it.address?.countryName || it.address?.countryCode || '',
      })).filter((x) => x.code) : [];
      const merged = [...remote, ...local];
      const seen = new Set<string>();
      return merged.filter(a => (seen.has(a.code) ? false : (seen.add(a.code), true)));
    } catch {
      return local;
    }
  }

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

  useEffect(() => {
    if (dCity.trim().length >= 2) {
      resolveCity(dCity).then(setOptions).catch(() => setOptions([]));
    } else {
      setOptions([]);
    }
  }, [dCity]);

  const nights = useMemo(() => {
    try {
      const ci = new Date(checkIn);
      const co = new Date(checkOut);
      const diff = Math.max(0, Math.round((co.getTime() - ci.getTime()) / (1000*60*60*24)));
      return diff || 1;
    } catch { return 1; }
  }, [checkIn, checkOut]);

  async function searchHotels(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cityCode = await normalizeCity(city);
  const qsHotelIds = manualHotelIds.trim() ? `&hotelIds=${encodeURIComponent(manualHotelIds.trim())}` : '';
  const res = await apiFetch(`/booking/hotels?city=${cityCode}&adults=${adults}&roomQuantity=${rooms}&checkInDate=${checkIn}&checkOutDate=${checkOut}&idsLimit=${idsLimit}&allowFallback=${includeDemo}${qsHotelIds}`);
    const data = Array.isArray(res) ? res : (res?.data || []);
    setMeta(res?.meta || null);
      const mapped = (data as any[]).map((item: any) => {
        const hotel = item.hotel || {};
        const offer = Array.isArray(item.offers) ? item.offers[0] : item.offer || {};
        // Price: prefer total, then compute from perNight * nights if available
        const totalRaw = offer?.price?.total ?? offer?.price?.grandTotal ?? null;
        let price = 0;
        if (totalRaw != null && totalRaw !== '') {
          const n = Number(totalRaw);
          price = Number.isFinite(n) ? n : price;
        } else if (offer?.price?.perNight) {
          const pn = Number(offer.price.perNight);
          if (Number.isFinite(pn)) price = pn * nights;
        }
        const currency = offer?.price?.currency || res?.meta?.currency || 'USD';
        const media = hotel.media || hotel.images || [];
        // Collect all available photo URLs
        const photos: string[] = Array.isArray(media)
          ? media
              .map((m: any) => m?.uri || m?.url || m?.href || '')
              .filter((u: string) => !!u)
          : [];
        const idGuess = item.id || hotel.hotelId || hotel.chainCode + (hotel.iataCode || '') || hotel.name || Math.random().toString(36).slice(2);
        // Fallback placeholder seeded by id to keep consistency across renders
        const placeholder = `https://picsum.photos/seed/${encodeURIComponent(String(idGuess))}/320/240`;
        const photo = photos[0] || placeholder;
        const rating = parseFloat(hotel.rating || hotel.starRating || offer?.hotel?.rating || '0') || undefined;
        const amenities = hotel.amenities || offer?.room?.typeEstimated?.amenities || [];
        const amenStrs = (Array.isArray(amenities) ? amenities : []).map((a: any)=> String(a).toUpperCase());
        const boardType = offer?.boardType || offer?.board_code; // e.g., BREAKFAST, ROOM_ONLY
        const hasBreakfast = !!(boardType && /BREAKFAST/i.test(boardType)) || amenStrs.some(s => s.includes('BREAKFAST')) || !!offer?.policies?.breakfastIncluded;
        const wifi = amenStrs.some(s => s.includes('WIFI') || s.includes('WI-FI'));
        const pool = amenStrs.some(s => s.includes('POOL'));
        const cancellations = offer?.policies?.cancellations || [];
        const freeCancel = !!offer?.policies?.freeCancellation || (Array.isArray(cancellations) && cancellations.some((c: any) => /FREE/i.test(c?.type || '') || /FREE/i.test(c?.description || '')));
        const nonRefundable = Array.isArray(cancellations) && cancellations.some((c: any) => /NOT_REFUNDABLE/i.test(c?.type || ''));
        const refundable = !nonRefundable;
        const payAtProperty = !!offer?.policies?.payAtProperty;
        const address = [
          ...(hotel.address?.lines || []),
          hotel.address?.cityName,
          hotel.address?.postalCode,
          hotel.address?.countryCode,
        ].filter(Boolean).join(', ');
        return {
          id: idGuess,
          name: hotel.name || 'Hotel',
          rating,
          address,
          photo,
          photos,
          price: Math.max(0, Math.round(price)),
          currency,
          nights,
          amenities: Array.isArray(amenities) ? amenities.slice(0, 8) : [],
          amenFlags: { breakfast: hasBreakfast, wifi, pool },
          policies: { freeCancel, refundable, cancellations, payAtProperty },
          boardType,
          perNight: nights ? Math.round(price / nights) : Math.round(price),
          raw: item,
        };
      });
  setResults(mapped);
      if (!mapped.length) show('No hotels found for your criteria', 'info');
      else show(`Found ${mapped.length} hotel${mapped.length>1?'s':''}`, 'success');
      setPage(1);
    } catch (err: any) {
  setResults([]);
  setMeta(null);
      setError(err?.message || 'Failed to fetch hotels.');
      show('Hotel search failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  // persist basic prefs
  useEffect(() => {
    const payload = { city, adults, rooms, checkIn, checkOut };
    try { localStorage.setItem('vacafy_hotels_prefs', JSON.stringify(payload)); } catch {}
  }, [city, adults, rooms, checkIn, checkOut]);

  // load saved prefs
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('vacafy_hotels_prefs') || 'null');
      if (saved) {
        setCity(saved.city || '');
        setAdults(saved.adults || 2);
        setRooms(saved.rooms || 1);
        setCheckIn(saved.checkIn || checkIn);
        setCheckOut(saved.checkOut || checkOut);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredAndSorted = useMemo(() => {
    let arr = [...results];
    // filters
    arr = arr.filter(h => {
      if (minPrice !== '' && h.price < minPrice) return false;
      if (maxPrice !== '' && h.price > maxPrice) return false;
      if (minStars > 0 && (parseFloat(h.rating || 0) < minStars)) return false;
      if (filterBreakfast && !h.amenFlags?.breakfast) return false;
      if (filterWifi && !h.amenFlags?.wifi) return false;
      if (filterPool && !h.amenFlags?.pool) return false;
      if (filterFreeCancel && !h.policies?.freeCancel) return false;
      if (filterRefundable && !h.policies?.refundable) return false;
      return true;
    });
    // sort
    switch (sortBy) {
      case 'price': arr.sort((a,b)=>a.price-b.price); break;
      case 'perNight': arr.sort((a,b)=>a.perNight-b.perNight); break;
      case 'rating': arr.sort((a,b)=>(b.rating||0)-(a.rating||0)); break;
      case 'name': arr.sort((a,b)=>String(a.name).localeCompare(String(b.name))); break;
    }
    return arr;
  }, [results, minPrice, maxPrice, minStars, filterBreakfast, filterWifi, filterPool, filterFreeCancel, filterRefundable, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, page, pageSize]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-rose-50 to-indigo-50 animate-fade">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <Typography variant="h1">Find a Stay</Typography>
          <Link to="/"><span className="text-sm text-blue-600 hover:text-blue-700">← Back to Home</span></Link>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 pb-10">
        <Card variant="elevated" className="sticky top-4 backdrop-blur-sm bg-white/85 animate-scale">
          {error && (
            <div className="p-3 rounded mb-4 bg-red-50 text-red-700 border border-red-200">{error}</div>
          )}
          <form onSubmit={searchHotels} className="grid grid-cols-1 lg:grid-cols-6 gap-4">
            <div className="relative lg:col-span-2">
              <label className="block text-sm font-medium mb-1">City</label>
              <input
                autoComplete="off"
                className="w-full px-3 py-2 border rounded"
                placeholder="DEL or Delhi"
                value={city}
                onChange={(e)=>setCity(e.target.value)}
                onFocus={()=>setFocused(true)}
                onBlur={async ()=>{
                  setTimeout(()=>setFocused(false), 120);
                  const v = city.trim(); if (!v) { setCityHint(''); return; }
                  try{
                    const list = await resolveCity(v);
                    const code = (v.length===3 && /^[A-Za-z]{3}$/i.test(v)) ? v.toUpperCase() : (list[0]?.code || '').toUpperCase();
                    const name = list.find((it:any)=> String(it.code).toUpperCase()===code)?.name || list[0]?.name || '';
                    const country = list.find((it:any)=> String(it.code).toUpperCase()===code)?.country || list[0]?.country || '';
                    setCityHint(code ? `${code}${name?` — ${name}`:''}${country?` (${country})`:''}` : '');
                  }catch{ setCityHint(''); }
                }}
              />
              {cityHint && <div className="mt-1 text-xs text-gray-600">{cityHint}</div>}
              {focused && (options.length > 0 || (needsResolve(dCity) && dCity.trim().length>=2)) && (
                <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-60 overflow-auto animate-slide-down">
                  {options.map((o,i)=> {
                    const code = (o.code || '').toString().toUpperCase();
                    const name = o.name || '';
                    const country = o.country || '';
                    return (
                      <button type="button" key={code + name + i} className="px-3 py-2 w-full text-left hover:bg-gray-50" onMouseDown={() => { setCity(code); setOptions([]); }}>
                        <b>{code}</b> — {name} {country?`(${country})`:''}
                      </button>
                    );
                  })}
                  {!options.length && needsResolve(dCity) && dCity.trim().length>=2 && (
                    <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Check-in</label>
              <input type="date" className="w-full px-3 py-2 border rounded" value={checkIn} onChange={(e)=>setCheckIn(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Check-out</label>
              <input type="date" className="w-full px-3 py-2 border rounded" value={checkOut} onChange={(e)=>setCheckOut(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Adults</label>
              <select className="w-full px-3 py-2 border rounded" value={adults} onChange={(e)=>setAdults(parseInt(e.target.value))}>
                {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Rooms</label>
              <select className="w-full px-3 py-2 border rounded" value={rooms} onChange={(e)=>setRooms(parseInt(e.target.value))}>
                {[1,2,3,4].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Search depth</label>
              <select className="w-full px-3 py-2 border rounded" value={idsLimit} onChange={(e)=>setIdsLimit(parseInt(e.target.value))}>
                <option value={40}>Basic (faster)</option>
                <option value={80}>Extended</option>
                <option value={200}>Max (more hotels)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input id="includeDemo" type="checkbox" className="h-4 w-4" checked={includeDemo} onChange={(e)=>setIncludeDemo(e.target.checked)} />
              <label htmlFor="includeDemo" className="text-sm select-none">Include demo listings if live inventory is limited</label>
            </div>
            <div className="lg:col-span-3">
              <label className="block text-sm font-medium mb-1">Advanced: Specific hotelIds</label>
              <input
                type="text"
                className="w-full px-3 py-2 border rounded"
                placeholder="Comma-separated hotelIds (optional)"
                value={manualHotelIds}
                onChange={(e)=>setManualHotelIds(e.target.value)}
              />
              <div className="mt-1 text-xs text-gray-500">If provided, search will focus on these properties.</div>
            </div>
            <div className="md:col-span-4 lg:col-span-6">
              <Button type="submit" disabled={loading}>{loading ? 'Searching…' : 'Search Hotels'}</Button>
            </div>
          </form>

          {/* Toolbar */}
          <div className="mt-4 flex flex-col gap-3">
            {(!loading && results.length === 0 && meta?.hints) && (
              <div className="p-3 rounded bg-yellow-50 text-yellow-800 border border-yellow-200 text-sm">
                <div className="font-medium mb-1">No live inventory returned</div>
                <ul className="list-disc pl-5">
                  {(meta.hints as string[]).slice(0,3).map((h, i)=> <li key={i}>{h}</li>)}
                </ul>
                {meta.lastError && <div className="mt-1 text-xs text-yellow-700/90">Last provider error: {String(meta.lastError).slice(0,240)}</div>}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm text-gray-600">
                {filteredAndSorted.length ? `${filteredAndSorted.length} match${filteredAndSorted.length>1?'es':''}` : '—'}
              </div>
              {meta && (
                <div className="text-xs text-gray-600 flex items-center gap-2">
                  {meta.curated && <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">Source: curated hotelIds</span>}
                  {meta.usedEndpoint && <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Source: {String(meta.usedEndpoint).includes('/v3') ? 'v3 city' : 'city/geocode'}</span>}
                </div>
              )}
              <div className="flex items-center gap-2">
                <button type="button" className="px-2 py-1 rounded border bg-white hover:bg-gray-50 text-xs" onClick={clearAmadeusToken}>Clear token</button>
                <span className="text-sm">Sort</span>
                <select className="border rounded px-2 py-1 text-sm" value={sortBy} onChange={(e)=>setSortBy(e.target.value as any)}>
                  <option value="price">Price (total)</option>
                  <option value="perNight">Price (per night)</option>
                  <option value="rating">Rating</option>
                  <option value="name">Name</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 text-sm">
                <span>Price</span>
                <input type="number" className="w-24 border rounded px-2 py-1" placeholder="min" value={minPrice} onChange={(e)=>setMinPrice(e.target.value===''?'':Math.max(0, Number(e.target.value)))} />
                <span>–</span>
                <input type="number" className="w-24 border rounded px-2 py-1" placeholder="max" value={maxPrice} onChange={(e)=>setMaxPrice(e.target.value===''?'':Math.max(0, Number(e.target.value)))} />
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span>Min stars</span>
                <select className="border rounded px-2 py-1" value={minStars} onChange={(e)=>setMinStars(parseInt(e.target.value))}>
                  {[0,1,2,3,4,5].map(n=> <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <button type="button" className={`px-2 py-1 rounded border ${filterBreakfast?'bg-blue-600 text-white border-blue-600':'bg-white hover:bg-gray-50'}`} onClick={()=>setFilterBreakfast(v=>!v)}>Breakfast</button>
                <button type="button" className={`px-2 py-1 rounded border ${filterWifi?'bg-blue-600 text-white border-blue-600':'bg-white hover:bg-gray-50'}`} onClick={()=>setFilterWifi(v=>!v)}>Wi‑Fi</button>
                <button type="button" className={`px-2 py-1 rounded border ${filterPool?'bg-blue-600 text-white border-blue-600':'bg-white hover:bg-gray-50'}`} onClick={()=>setFilterPool(v=>!v)}>Pool</button>
                <button type="button" className={`px-2 py-1 rounded border ${filterFreeCancel?'bg-blue-600 text-white border-blue-600':'bg-white hover:bg-gray-50'}`} onClick={()=>setFilterFreeCancel(v=>!v)}>Free cancel</button>
                <button type="button" className={`px-2 py-1 rounded border ${filterRefundable?'bg-blue-600 text-white border-blue-600':'bg-white hover:bg-gray-50'}`} onClick={()=>setFilterRefundable(v=>!v)}>Refundable</button>
                {(minPrice!=='' || maxPrice!=='' || minStars>0 || filterBreakfast || filterWifi || filterPool || filterFreeCancel || filterRefundable) && (
                  <button type="button" className="px-2 py-1 rounded border bg-white hover:bg-gray-50" onClick={()=>{ setMinPrice(''); setMaxPrice(''); setMinStars(0); setFilterBreakfast(false); setFilterWifi(false); setFilterPool(false); setFilterFreeCancel(false); setFilterRefundable(false); }}>Reset</button>
                )}
              </div>
              <div className="flex-1" />
              <div className="flex items-center gap-2 text-sm">
                <span>Page</span>
                <button type="button" className="px-2 py-1 rounded border bg-white hover:bg-gray-50" disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}>Prev</button>
                <span>{page}/{totalPages}</span>
                <button type="button" className="px-2 py-1 rounded border bg-white hover:bg-gray-50" disabled={page>=totalPages} onClick={()=>setPage(p=>Math.min(totalPages,p+1))}>Next</button>
                <select className="border rounded px-2 py-1" value={pageSize} onChange={(e)=>{ setPageSize(parseInt(e.target.value)); setPage(1); }}>
                  {[5,10,20,50].map(n => <option key={n} value={n}>{n}/page</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="mt-4 space-y-4 animate-fade-up">
            {loading ? (
              <div className="space-y-4">
                {[1,2,3].map(i => (
                  <div key={i} className="border rounded p-4 animate-pulse bg-white/60">
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-24 bg-gray-200 rounded" />
                      <div className="flex-1">
                        <div className="h-6 w-48 bg-gray-200 rounded" />
                        <div className="mt-2 h-4 w-64 bg-gray-200 rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              pageItems.map((h, idx) => (
                <div key={h.id} className="border rounded p-4 bg-white interactive-card" style={{ animationDelay: `${idx*40}ms` }}>
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="w-full md:w-40 h-28 md:h-28 bg-gray-100 rounded overflow-hidden">
                      <img src={h.photo} alt={h.name} loading="lazy" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-lg font-semibold">{h.name}</div>
                          <div className="text-sm text-gray-600 truncate">{h.address || '—'}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold">{h.currency} {h.price}</div>
                          <div className="text-xs text-gray-500">Total for {h.nights} night{h.nights>1?'s':''}</div>
                          <div className="text-xs text-gray-500">≈ {h.currency} {h.perNight} / night</div>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2 text-amber-600">
                          {h.rating ? (
                            <span className="text-sm">⭐ {Number(h.rating).toFixed(1)}</span>
                          ) : (
                            <span className="text-sm text-gray-500">No rating</span>
                          )}
                          {h.policies?.freeCancel && <span className="px-2 py-1 text-xs rounded bg-green-100 text-green-700">Free cancel</span>}
                          {h.amenFlags?.breakfast && <span className="px-2 py-1 text-xs rounded bg-amber-100 text-amber-700">Breakfast</span>}
                          {h.policies?.payAtProperty && <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-700">Pay at property</span>}
                          {h.amenFlags?.wifi && <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-700">Wi‑Fi</span>}
                        </div>
                        <div className="flex-1" />
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                          {h.amenities?.slice(0,4).map((a: string, i: number) => (
                            <span key={i} className="px-2 py-1 bg-gray-100 rounded">{a}</span>
                          ))}
                        </div>
                        <div className="flex-1" />
                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={()=>setDetail({ open: true, item: h })}>Details</Button>
                          <Button size="sm" onClick={()=>show('Hotel booking flow not wired yet', 'info')}>Book</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          {/* Details Modal */}
          {detail.open && (
            <Modal open={detail.open} title={detail.item?.name || 'Hotel details'} onClose={()=>setDetail({ open: false, item: null })}>
              <div className="space-y-3">
                {Array.isArray(detail.item?.photos) && detail.item.photos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {detail.item.photos.slice(0, 6).map((u: string, i: number) => (
                      <img key={i} src={u} alt={`${detail.item.name} ${i+1}`} loading="lazy" className="w-full h-28 object-cover rounded" />
                    ))}
                  </div>
                ) : (
                  detail.item?.photo && <img src={detail.item.photo} alt={detail.item.name} className="w-full h-40 object-cover rounded" />
                )}
                <div className="text-sm text-gray-600">{detail.item?.address}</div>
                <div className="flex items-center gap-2 text-sm">
                  {detail.item?.rating ? <span>⭐ {Number(detail.item.rating).toFixed(1)}</span> : <span>No rating</span>}
                  {detail.item?.boardType && <span className="px-2 py-1 rounded bg-gray-100">Board: {String(detail.item.boardType).split('_').join(' ')}</span>}
                </div>
                <div className="text-sm">
                  <div className="font-medium mb-1">Price</div>
                  <div>{detail.item?.currency} {detail.item?.price} total • ~{detail.item?.currency} {detail.item?.perNight} / night</div>
                </div>
                <div className="text-sm">
                  <div className="font-medium mb-1">Amenities</div>
                  <div className="flex flex-wrap gap-2">
                    {(detail.item?.amenities || []).map((a: string, i: number) => (
                      <span key={i} className="px-2 py-1 rounded bg-gray-100">{a}</span>
                    ))}
                  </div>
                </div>
                <div className="text-sm">
                  <div className="font-medium mb-1">Policies</div>
                  <ul className="list-disc pl-5">
                    {detail.item?.policies?.payAtProperty && (
                      <li>Pay at property available</li>
                    )}
                    {detail.item?.amenFlags?.breakfast && (
                      <li>Breakfast included</li>
                    )}
                    {Array.isArray(detail.item?.policies?.cancellations) && detail.item.policies.cancellations.length ? (
                      detail.item.policies.cancellations.map((c: any, i: number) => (
                        <li key={i}>
                          {(c?.type || '').toString().replaceAll('_',' ')} {c?.deadline ? `before ${c.deadline}` : ''}
                          {c?.amount ? ` • Fee: ${c.amount.currency} ${c.amount.total}` : ''}
                        </li>
                      ))
                    ) : (
                      <li>No detailed cancellation policy provided</li>
                    )}
                  </ul>
                </div>
                <div className="flex justify-end gap-2 mt-2">
                  <Button variant="ghost" onClick={()=>setDetail({ open: false, item: null })}>Close</Button>
                </div>
              </div>
            </Modal>
          )}
        </Card>
      </div>
    </div>
  );
}
