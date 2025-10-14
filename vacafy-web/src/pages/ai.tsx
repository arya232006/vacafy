import React from 'react';
import { Button, Card, Typography } from '../components';
import { Link } from 'react-router-dom';
import { useToast } from '../components/Toast';
import { apiFetch, getApiBase } from '../lib/api';
import { findLocalAirports } from '../lib/iata';

function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

async function resolveCity(q: string) {
  const local = findLocalAirports(q).map(l => ({ code: l.code, name: l.name, country: l.country }));
  try {
    const r = await apiFetch(`/booking/resolve-city?q=${encodeURIComponent(q)}`);
    const arr = (r?.results ?? r?.data ?? r) as any[];
    const remote = Array.isArray(arr) ? arr.map((it) => ({
      code: (it.code || it.iataCode || it.airportCode || '').toString().toUpperCase(),
      name: it.name || it.detailedName || it.cityName || it.address?.cityName || '',
      country: it.country || it.address?.countryName || it.address?.countryCode || '',
      lat: it.geoCode?.latitude ?? it.latitude ?? it.lat ?? it.location?.lat ?? undefined,
      lon: it.geoCode?.longitude ?? it.longitude ?? it.lon ?? it.location?.lon ?? undefined,
    })).filter((x) => x.code) : [];
    const merged = [...remote, ...local];
    const seen = new Set<string>();
    return merged.filter(a => (seen.has(a.code) ? false : (seen.add(a.code), true)));
  } catch { return local; }
}

export default function AIAssistPage() {
  const { show } = useToast();
  const [tab, setTab] = React.useState<'itinerary'|'guide'|'recommend'|'reviews'|'similar'>('itinerary');
  const [provider, setProvider] = React.useState<{selected?:string; model?:string; base?:string}|null>(null);
  React.useEffect(()=>{
    apiFetch('/ai/provider-status').then((p:any)=>{
      setProvider({ selected: p?.selection?.selected, model: p?.provider_config?.LLM_MODEL || p?.provider_config?.OPENAI_MODEL, base: getApiBase() });
    }).catch(()=>setProvider({base: getApiBase()} as any));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white animate-fade">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <Typography variant="h1">AI Assist</Typography>
          <Link to="/"><span className="text-sm text-blue-600 hover:text-blue-700">← Back to Home</span></Link>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 pb-10">
        <Card variant="elevated" className="animate-scale">
          <div className="flex flex-wrap gap-2 mb-4">
            {[
              {key:'itinerary', label:'Itinerary'},
              {key:'guide', label:'Destination Guide'},
              {key:'recommend', label:'Recommendations'},
              {key:'reviews', label:'Reviews Summary'},
              {key:'similar', label:'Similar Attractions'},
            ].map(({key,label}) => (
              <button key={key} className={`px-3 py-2 rounded border text-sm ${tab===key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'}`} onClick={()=>setTab(key as any)}>{label}</button>
            ))}
          </div>
          {tab==='itinerary' && <ItineraryTool onToast={(m,t)=>show(m,t as any)} />}
          {tab==='guide' && <GuideTool onToast={(m,t)=>show(m,t as any)} />}
          {tab==='recommend' && <RecommendTool onToast={(m,t)=>show(m,t as any)} />}
          {tab==='reviews' && <ReviewsTool onToast={(m,t)=>show(m,t as any)} />}
          {tab==='similar' && <SimilarTool onToast={(m,t)=>show(m,t as any)} />}
        </Card>
        <div className="mt-3 text-xs text-gray-500 flex items-center gap-2">
          <span className="px-2 py-1 bg-gray-100 border rounded">API: {provider?.base || getApiBase()}</span>
          {provider?.selected && <span className="px-2 py-1 bg-gray-100 border rounded">LLM: {provider.selected}{provider?.model?` • ${provider.model}`:''}</span>}
        </div>
      </div>
    </div>
  );
}

function ItineraryTool({ onToast }:{ onToast:(m:string,t?:'info'|'success'|'error')=>void }){
  const [destination, setDestination] = React.useState('');
  const [start, setStart] = React.useState('');
  const [end, setEnd] = React.useState('');
  const [prefs, setPrefs] = React.useState('');
  const [budget, setBudget] = React.useState<'budget'|'mid'|'lux'|''>('');
  const [rich, setRich] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  const [showRaw, setShowRaw] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const payload = {
        destination: destination.trim(),
        startDate: start,
        endDate: end,
        preferences: prefs.split(',').map(s=>s.trim()).filter(Boolean),
        budget: budget || undefined,
        rich,
      };
  const data = await apiFetch(`/ai/itinerary`, { method:'POST', body: JSON.stringify(payload) });
      setResult(data);
      onToast('Itinerary ready','success');
    } catch (e:any) {
      onToast(e?.message || 'Failed to generate itinerary','error');
    } finally { setLoading(false); }
  }

  return (
    <div>
      <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2">
          <label className="block text-sm font-medium mb-1">Destination</label>
          <input className="w-full px-3 py-2 border rounded" placeholder="Paris or Bali" value={destination} onChange={e=>setDestination(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Start</label>
          <input type="date" className="w-full px-3 py-2 border rounded" value={start} onChange={e=>setStart(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">End</label>
          <input type="date" className="w-full px-3 py-2 border rounded" value={end} onChange={e=>setEnd(e.target.value)} />
        </div>
        <div className="lg:col-span-2">
          <label className="block text-sm font-medium mb-1">Preferences</label>
          <input className="w-full px-3 py-2 border rounded" placeholder="museums, street food" value={prefs} onChange={e=>setPrefs(e.target.value)} />
        </div>
        <div className="flex items-end gap-3">
          <select className="px-3 py-2 border rounded" value={budget} onChange={e=>setBudget(e.target.value as any)}>
            <option value="">Budget: any</option>
            <option value="budget">Budget</option>
            <option value="mid">Mid</option>
            <option value="lux">Lux</option>
          </select>
          <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={rich} onChange={e=>setRich(e.target.checked)} /> Structured (server)</label>
          <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={showRaw} onChange={e=>setShowRaw(e.target.checked)} /> Show raw JSON</label>
        </div>
        <div className="lg:col-span-6">
          <Button type="submit" disabled={loading}>{loading?'Thinking…':'Generate'}</Button>
        </div>
      </form>
      {result && (
        <div className="mt-4 animate-fade-up">
          {showRaw ? (
            <pre className="whitespace-pre-wrap text-sm p-3 bg-white border rounded">{JSON.stringify(result,null,2)}</pre>
          ) : (
            <RenderItinerary data={result} />
          )}
        </div>
      )}
    </div>
  );
}

function RenderItinerary({ data }:{ data:any }){
  // Parse raw if present
  let g:any = data;
  try {
    if (typeof data.raw === 'string') g = JSON.parse(data.raw);
    else if (data.raw && typeof data.raw === 'object') g = data.raw;
  } catch { /* noop */ }

  // structured itinerary variants
  const days = g.days || g.itinerary || g.plan || [];
  if (data.mode==='rich' && Array.isArray(days) && days.length) {
    return (
      <div className="space-y-3">
        {days.map((d:any, i:number)=> {
          const parts = d.parts || d.items || d.schedule || [];
          const dayNo = d.day || i+1;
          const date = d.date || d.when || '';
          return (
            <div key={i} className="border rounded p-3 bg-white">
              <div className="font-semibold mb-1">Day {dayNo}{date?` • ${date}`:''}</div>
              <ul className="list-disc pl-5">
                {parts.map((p:any, j:number)=> (
                  <li key={j}><b>{p.timeSlot||p.time||'Time'}:</b> {p.activity||p.title||p.place||'—'} {p.reason? <span className="text-gray-500">— {p.reason}</span> : null}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    );
  }
  // unstructured text fallback
  if (data.itinerary || g.text || g.summary) {
    const txt = data.itinerary || g.text || g.summary;
    return <pre className="whitespace-pre-wrap text-sm p-3 bg-white border rounded">{txt}</pre>;
  }
  return <pre className="whitespace-pre-wrap text-sm p-3 bg-white border rounded">{JSON.stringify(data,null,2)}</pre>;
}

function GuideTool({ onToast }:{ onToast:(m:string,t?:'info'|'success'|'error')=>void }){
  const [city, setCity] = React.useState('');
  const [rich, setRich] = React.useState(true);
  const [focused, setFocused] = React.useState(false);
  const [opts, setOpts] = React.useState<any[]>([]);
  const dCity = useDebounced(city);
  React.useEffect(() => {
    if (dCity.trim().length>=2) resolveCity(dCity).then(setOpts).catch(()=>setOpts([])); else setOpts([]);
  }, [dCity]);
  const [loading, setLoading] = React.useState(false);
  const [data, setData] = React.useState<any>(null);
  const [showRaw, setShowRaw] = React.useState(false);
  async function fetchGuide(e: React.FormEvent){
    e.preventDefault(); setLoading(true); setData(null);
    try {
  const isThree = city.trim().length===3 && /^[A-Za-z]{3}$/i.test(city);
  const list = await resolveCity(city.trim());
  const code = isThree ? city.trim().toUpperCase() : list[0]?.code;
      if (!code) throw new Error('Enter a city or code');
  const res = await apiFetch(`/ai/destination-guide?city=${code}&rich=${rich?'true':'false'}`);
      setData(res); onToast('Guide ready','success');
    } catch(e:any){ onToast(e?.message || 'Failed to fetch guide','error'); } finally { setLoading(false); }
  }
  return (
    <div>
      <form onSubmit={fetchGuide} className="grid grid-cols-1 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-3">
          <label className="block text-sm font-medium mb-1">City (IATA code or name)</label>
          <input className="w-full px-3 py-2 border rounded" value={city} onChange={e=>setCity(e.target.value)} placeholder="DEL or Delhi" onFocus={()=>setFocused(true)} onBlur={()=>setTimeout(()=>setFocused(false),120)} />
          {focused && opts.length>0 && (
            <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-60 overflow-auto animate-slide-down">
              {opts.map((o,i)=> (
                <button type="button" key={i} className="px-3 py-2 w-full text-left hover:bg-gray-50" onMouseDown={()=>{ setCity(o.code); setOpts([]); }}>
                  <b>{o.code}</b> — {o.name} {o.country?`(${o.country})`:''}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-end gap-3">
          <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={rich} onChange={e=>setRich(e.target.checked)} /> Structured (server)</label>
          <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={showRaw} onChange={e=>setShowRaw(e.target.checked)} /> Show raw JSON</label>
          <Button type="submit" disabled={loading}>{loading?'Loading…':'Get Guide'}</Button>
        </div>
      </form>
      {data && (
        showRaw ? (
          <pre className="mt-4 whitespace-pre-wrap text-sm p-3 bg-white border rounded">{JSON.stringify(data,null,2)}</pre>
        ) : (
          <RenderGuide data={data} />
        )
      )}
    </div>
  );
}

function RenderGuide({ data }:{ data:any }){
  // Simple accordion section wrapper
  function SectionCard({ title, count, children, defaultOpen=true }:{ title:string; count?:number|string; children:any; defaultOpen?:boolean }){
    const [open, setOpen] = React.useState(defaultOpen);
    return (
      <div className="border rounded bg-white">
        <button type="button" onClick={()=>setOpen(o=>!o)} className="w-full flex items-center justify-between px-3 py-2">
          <div className="font-semibold">{title} {count?`(${count})`:''}</div>
          <div className="text-gray-500 text-sm">{open?'▾':'▸'}</div>
        </button>
        {open && <div className="px-3 pb-3">{children}</div>}
      </div>
    );
  }
  if (data.mode==='rich') {
    // Backend may return structured content inside data.raw (string or object). Parse and normalize.
    let g: any = data;
    try {
      if (typeof data.raw === 'string') {
        g = JSON.parse(data.raw);
      } else if (data.raw && typeof data.raw === 'object') {
        g = data.raw;
      }
    } catch { /* fallback to original data if parse fails */ }

    // Normalize alternate key styles from different providers
    const overview = g.overview || g.Overview || g.summary || '';
    const whenToVisit = g.whenToVisit || g.when_to_visit || g.seasons || [];
    const topAreas = g.topAreas || g.areas || g.neighborhoods || [];
    const mustDo = g.mustDo || g.must_do || g.mustsee || g.mustSee || [];
    const foods = g.foods || g.cuisines || [];
    const transport = g.transport || g.transit || [];
    const budget = g.budgetBreakdown || g.budget_breakdown || g.budget || {};
    const arr = (v:any) => Array.isArray(v) ? v : (v==null ? [] : [v]);

    const wtCount = Array.isArray(whenToVisit) ? whenToVisit.length : 0;
    const taCount = Array.isArray(topAreas) ? topAreas.length : 0;
    const mdCount = Array.isArray(mustDo) ? mustDo.length : 0;
    const fdCount = Array.isArray(foods) ? foods.length : 0;
    const trCount = Array.isArray(transport) ? transport.length : 0;

    return (
      <div className="mt-4 space-y-3 animate-fade-up">
        <SectionCard title="Overview">
          <div className="text-sm">{overview || '—'}</div>
        </SectionCard>
        <SectionCard title="When to Visit" count={wtCount}>
          <ul className="list-disc pl-5 text-sm mt-1">{(whenToVisit||[]).map((w:any,i:number)=>{
          const pros = arr(w?.pros ?? w?.good).join(', ') || '—';
          const cons = arr(w?.cons ?? w?.bad).join(', ') || '—';
          return (<li key={i}><b>{w?.season||w?.name||'Season'}:</b> pros: {pros}; cons: {cons}</li>);
          })}</ul>
        </SectionCard>
        <SectionCard title="Top Areas" count={taCount}>
          <ul className="list-disc pl-5 text-sm mt-1">{(topAreas||[]).map((a:any,i:number)=>(<li key={i}><b>{a.name||a.area||'Area'}:</b> {a.why||a.reason||'-'}</li>))}</ul>
        </SectionCard>
        <SectionCard title="Must Do" count={mdCount}>
          <ul className="list-disc pl-5 text-sm mt-1">{(mustDo||[]).map((m:any,i:number)=>(<li key={i}><b>{m.title||m.name||'Activity'}:</b> {m.reason||m.desc||'-'} {m.idealTime?`(${m.idealTime})`:''}</li>))}</ul>
        </SectionCard>
        <SectionCard title="Foods" count={fdCount}>
          <ul className="list-disc pl-5 text-sm mt-1">{(foods||[]).map((f:any,i:number)=>(<li key={i}><b>{f.name||f.item||'Dish'}:</b> {f.desc||f.description||'-'}</li>))}</ul>
        </SectionCard>
        <SectionCard title="Transport" count={trCount}>
          <ul className="list-disc pl-5 text-sm mt-1">{(transport||[]).map((t:any,i:number)=>(<li key={i}><b>{t.mode||t.type||'Mode'}:</b> {t.tip||t.tips||t.info||'-'}</li>))}</ul>
        </SectionCard>
        <SectionCard title="Budget">
          {typeof budget === 'object' ? (
            <div className="text-sm mt-1">Low: {budget.low || '—'} • Mid: {budget.mid || '—'} • High: {budget.high || '—'}</div>
          ) : (
            <div className="text-sm mt-1">{String(budget || '—')}</div>
          )}
        </SectionCard>
      </div>
    );
  }
  if (data.guide) return <pre className="mt-4 whitespace-pre-wrap text-sm p-3 bg-white border rounded">{data.guide}</pre>;
  return <pre className="mt-4 whitespace-pre-wrap text-sm p-3 bg-white border rounded">{JSON.stringify(data,null,2)}</pre>;
}

function RecommendTool({ onToast }:{ onToast:(m:string,t?:'info'|'success'|'error')=>void }){
  const [limit, setLimit] = React.useState(5);
  const [loading, setLoading] = React.useState(false);
  const [items, setItems] = React.useState<any[]>([]);
  async function run(){
    setLoading(true); setItems([]);
    try {
  const res = await apiFetch(`/ai/recommendations?limit=${limit}`);
      let arr:any[] = [];
      if (Array.isArray(res)) arr = res;
      else if (Array.isArray(res?.data)) arr = res.data;
      else if (res?.raw) {
        try {
          const r = typeof res.raw==='string' ? JSON.parse(res.raw) : res.raw;
          arr = Array.isArray(r) ? r : (Array.isArray(r?.items)? r.items : (Array.isArray(r?.recommendations)? r.recommendations : []));
        } catch { arr = []; }
      }
      setItems(arr);
      onToast('Recommendations ready','success');
    } catch(e:any){ onToast(e?.message||'Failed to load recommendations','error'); } finally { setLoading(false); }
  }
  return (
    <div>
      <div className="flex items-center gap-3">
        <label className="text-sm">Limit</label>
        <select className="px-3 py-2 border rounded" value={limit} onChange={e=>setLimit(parseInt(e.target.value))}>{[3,5,10,15].map(n=>(<option key={n} value={n}>{n}</option>))}</select>
        <Button onClick={run} disabled={loading}>{loading?'Loading…':'Personalize'}</Button>
      </div>
      <div className="mt-4 space-y-3">
        {items.map((it, i)=> (
          <div key={it.id||i} className="border rounded p-3 bg-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold">{it.destination || it.place || it.city || it.title || '—'}</div>
                <div className="text-sm text-gray-600">{it.startDate || it.from || '—'} → {it.endDate || it.to || '—'}</div>
              </div>
              <div className="text-sm">⭐ {it.avgRating ?? it.rating ?? '—'} • {(it.reviewCount ?? it.reviews ?? 0)} reviews</div>
            </div>
          </div>
        ))}
        {!items.length && !loading && <div className="text-sm text-gray-600">No results (login may be required).</div>}
      </div>
    </div>
  );
}

function ReviewsTool({ onToast }:{ onToast:(m:string,t?:'info'|'success'|'error')=>void }){
  const [tripId, setTripId] = React.useState('');
  const [rich, setRich] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [data, setData] = React.useState<any>(null);
  const [showRaw, setShowRaw] = React.useState(false);
  async function run(e: React.FormEvent){
    e.preventDefault(); setLoading(true); setData(null);
    try {
  const res = await apiFetch(`/ai/reviews/summary?tripId=${encodeURIComponent(tripId)}&rich=${rich?'true':'false'}`);
      setData(res); onToast('Summary ready','success');
    } catch(e:any){ onToast(e?.message||'Failed to summarize','error'); } finally { setLoading(false); }
  }
  return (
    <div>
      <form onSubmit={run} className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[260px]">
          <label className="block text-sm font-medium mb-1">Trip ID</label>
          <input className="w-full px-3 py-2 border rounded" value={tripId} onChange={e=>setTripId(e.target.value)} placeholder="Mongo ObjectId" />
        </div>
        <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={rich} onChange={e=>setRich(e.target.checked)} /> Structured (server)</label>
        <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={showRaw} onChange={e=>setShowRaw(e.target.checked)} /> Show raw JSON</label>
        <Button type="submit" disabled={loading}>{loading?'Loading…':'Summarize'}</Button>
      </form>
      {data && (
        showRaw ? (
          <pre className="mt-4 whitespace-pre-wrap text-sm p-3 bg-white border rounded">{JSON.stringify(data,null,2)}</pre>
        ) : (
          <RenderReviews data={data} />
        )
      )}
    </div>
  );
}

function RenderReviews({ data }:{ data:any }){
  // Parse raw when present
  let g:any = data;
  try {
    if (typeof data?.raw === 'string') g = JSON.parse(data.raw);
    else if (data?.raw && typeof data.raw === 'object') g = data.raw;
  } catch { /* noop */ }

  // Rich mode renderer
  const summary: string | undefined = g?.summary || g?.text || g?.review || data?.summary || data?.text || data?.review || undefined;
  const sentiment = g?.sentiment || data?.sentiment || {};
  const overall = sentiment?.overall || g?.overallSentiment || data?.overallSentiment || undefined;
  const pros: string[] = (g?.pros || g?.highlights || data?.pros || data?.highlights || []);
  const cons: string[] = (g?.cons || data?.cons || []);
  const keywords: string[] = (g?.keywords || g?.tags || data?.keywords || data?.tags || []);
  const ratings = g?.ratings || data?.ratings || {};

  const hasStructured = overall || pros.length || cons.length || keywords.length || Object.keys(ratings).length;

  return (
    <div className="mt-4 space-y-3 animate-fade-up">
      {summary && (
        <div className="border rounded p-3 bg-white">
          <div className="font-semibold">Summary</div>
          <div className="text-sm mt-1">{summary}</div>
        </div>
      )}
      {overall && (
        <div className="border rounded p-3 bg-white">
          <div className="font-semibold">Overall Sentiment</div>
          <div className="text-sm mt-1">{overall}</div>
        </div>
      )}
      {pros.length>0 && (
        <div className="border rounded p-3 bg-white">
          <div className="font-semibold">Pros</div>
          <ul className="list-disc pl-5 text-sm mt-1">{pros.map((p,i)=>(<li key={i}>{p}</li>))}</ul>
        </div>
      )}
      {cons.length>0 && (
        <div className="border rounded p-3 bg-white">
          <div className="font-semibold">Cons</div>
          <ul className="list-disc pl-5 text-sm mt-1">{cons.map((c,i)=>(<li key={i}>{c}</li>))}</ul>
        </div>
      )}
      {keywords.length>0 && (
        <div className="border rounded p-3 bg-white">
          <div className="font-semibold">Keywords</div>
          <div className="flex flex-wrap gap-2 mt-2">
            {keywords.map((k,i)=>(<span key={i} className="text-xs px-2 py-1 bg-gray-100 rounded border">{k}</span>))}
          </div>
        </div>
      )}
      {Object.keys(ratings).length>0 && (
        <div className="border rounded p-3 bg-white">
          <div className="font-semibold">Ratings</div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
            {Object.entries(ratings).map(([k,v]: any, i:number)=>(
              <div key={i} className="text-sm bg-gray-50 rounded p-2 border flex items-center justify-between">
                <span className="text-gray-700">{k}</span>
                <span className="font-semibold">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {!summary && !hasStructured && (
        <div className="text-sm text-gray-600">No structured data to display.</div>
      )}
    </div>
  );
}

function SimilarTool({ onToast }:{ onToast:(m:string,t?:'info'|'success'|'error')=>void }){
  const CITY_COORDS: Record<string, { lat: number; lon: number }> = {
    DEL: { lat: 28.6139, lon: 77.2090 }, // New Delhi (approx city center)
    BOM: { lat: 19.0760, lon: 72.8777 }, // Mumbai
    BLR: { lat: 12.9716, lon: 77.5946 }, // Bengaluru
    MAA: { lat: 13.0827, lon: 80.2707 }, // Chennai
    HYD: { lat: 17.3850, lon: 78.4867 }, // Hyderabad
    GOI: { lat: 15.4909, lon: 73.8278 }, // Goa (Panaji approx)
    NYC: { lat: 40.7128, lon: -74.0060 },
    LON: { lat: 51.5074, lon: -0.1278 },
    PAR: { lat: 48.8566, lon: 2.3522 },
    SFO: { lat: 37.7749, lon: -122.4194 },
  };
  const [city, setCity] = React.useState('');
  const [seed, setSeed] = React.useState('');
  const [limit, setLimit] = React.useState(10);
  const [focused, setFocused] = React.useState(false);
  const [opts, setOpts] = React.useState<any[]>([]);
  const dCity = useDebounced(city);
  React.useEffect(() => { if (dCity.trim().length>=2) resolveCity(dCity).then(setOpts).catch(()=>setOpts([])); else setOpts([]); }, [dCity]);
  const [loading, setLoading] = React.useState(false);
  const [items, setItems] = React.useState<any[]>([]);
  async function run(e: React.FormEvent){
    e.preventDefault(); setLoading(true); setItems([]);
    try {
  const list = await resolveCity(city.trim());
  const isThree = city.trim().length===3 && /^[A-Za-z]{3}$/i.test(city);
  const typedCode = isThree ? city.trim().toUpperCase() : undefined;
  const code = typedCode || list[0]?.code;
  const first: any = list[0] ?? {};
  let lat = (first?.lat as number | undefined);
  let lon = (first?.lon as number | undefined);
      if (!code) throw new Error('Enter a city');
      // If coords are still missing, try approximate city center fallback for common codes
      if ((lat==null || lon==null) && code && CITY_COORDS[code]) {
        lat = CITY_COORDS[code].lat;
        lon = CITY_COORDS[code].lon;
      }
  // Proceed even if coordinates are missing; backend will attempt to resolve
  const q = new URLSearchParams({ city: code, seed, limit: String(limit) });
  // Request more provider results to improve similarity matching
  q.set('page[limit]', '50');
      if (lat!=null && lon!=null) { q.set('latitude', String(lat)); q.set('longitude', String(lon)); }
      let res: any;
      try {
  res = await apiFetch(`/ai/similar-attractions?${q.toString()}`);
      } catch (err: any) {
        // Fallback path: call booking/attractions directly and compute similarity on client
        if (lat!=null && lon!=null) {
          const bq = new URLSearchParams({ city: code, page_size: '50', pretty: 'false' });
          bq.set('latitude', String(lat)); bq.set('longitude', String(lon));
          const raw = await apiFetch(`/booking/attractions?${bq.toString()}`);
          const list = (raw?.data || raw?.attractions || []) as any[];
          const seedTokens = new Set((seed||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').split(' ').filter(Boolean));
          const scored = list.map(it=>{
            const name = String(it.name || it.title || '');
            const desc = String(it.shortDescription || it.description || '');
            const text = (name + ' ' + desc).toLowerCase();
            const tokens = new Set(text.replace(/[^a-z0-9]+/g,' ').split(' ').filter(Boolean));
            const inter = [...tokens].filter(t=>seedTokens.has(t)).length;
            const uni = new Set([...tokens, ...seedTokens]).size || 1;
            const score = inter / uni;
            return { it, score };
          })
          .filter(x=> (String(x.it.name||'').trim().toLowerCase() !== seed.trim().toLowerCase()))
          .sort((a,b)=> b.score - a.score)
          .slice(0, limit)
          .map(x=> x.it);
          setItems(scored);
          onToast('Found similar attractions (fallback)','success');
          return;
        }
        throw err;
      }
      let arr:any[] = [];
      if (Array.isArray(res?.similar)) arr = res.similar;
      else if (Array.isArray(res?.data)) arr = res.data;
      else if (res?.raw) {
        try {
          const r = typeof res.raw==='string' ? JSON.parse(res.raw) : res.raw;
          arr = Array.isArray(r) ? r : (Array.isArray(r?.similar)? r.similar : []);
        } catch { arr = []; }
      }
      setItems(Array.isArray(arr)?arr:[]);
      onToast('Found similar attractions','success');
    } catch(e:any){ onToast(e?.message||'Failed to fetch','error'); } finally { setLoading(false); }
  }
  return (
    <div>
      <form onSubmit={run} className="grid grid-cols-1 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <label className="block text-sm font-medium mb-1">City (IATA)</label>
          <input className="w-full px-3 py-2 border rounded" value={city} onChange={e=>setCity(e.target.value)} placeholder="DEL or Delhi" onFocus={()=>setFocused(true)} onBlur={()=>setTimeout(()=>setFocused(false),120)} />
          {focused && opts.length>0 && (
            <div className="absolute z-50 mt-1 w-full bg-white border rounded shadow max-h-60 overflow-auto animate-slide-down">
              {opts.map((o,i)=> (
                <button type="button" key={i} className="px-3 py-2 w-full text-left hover:bg-gray-50" onMouseDown={()=>{ setCity(o.code); setOpts([]); }}>
                  <b>{o.code}</b> — {o.name} {o.country?`(${o.country})`:''} {o.lat!=null && o.lon!=null ? `• ${o.lat.toFixed ? o.lat.toFixed(2):o.lat}, ${o.lon.toFixed?o.lon.toFixed(2):o.lon}`: ''}
                </button>
              ))}
            </div>
          )}
          <div className="text-xs text-gray-500 mt-1">Tip: picking from suggestions helps fill coordinates; it’s fine to proceed without them.</div>
        </div>
        <div className="lg:col-span-3">
          <label className="block text-sm font-medium mb-1">Attraction / Seed</label>
          <input className="w-full px-3 py-2 border rounded" value={seed} onChange={e=>setSeed(e.target.value)} placeholder="E.g., Red Fort" />
        </div>
        <div className="flex items-end gap-2">
          <select className="px-3 py-2 border rounded" value={limit} onChange={e=>setLimit(parseInt(e.target.value))}>{[5,10,20].map(n=>(<option key={n} value={n}>{n}</option>))}</select>
          <Button type="submit" disabled={loading}>{loading?'Loading…':'Find Similar'}</Button>
        </div>
      </form>
      <div className="mt-4 space-y-3">
        {items.map((it:any, i:number)=> (
          <div key={it.id||i} className="border rounded p-3 bg-white">
            <div className="font-semibold">{it.name || it.title}</div>
            <div className="text-sm text-gray-600">{it.shortDescription || it.description || '—'}</div>
          </div>
        ))}
        {!items.length && !loading && <div className="text-sm text-gray-600">No similar attractions found.</div>}
      </div>
    </div>
  );
}
